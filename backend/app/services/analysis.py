import hashlib
import json
import logging
from typing import Optional, List, Dict, Any
from uuid import UUID
from fastapi import HTTPException, status
from app.domain.entities import AnalysisMetadata, ModelExplanation, EvidenceCitation
from app.domain.ports import AnalysisRepositoryPort, FactSearchPort
from app.config import settings

logger = logging.getLogger("fnds.analysis")

# Redis connection for caching analysis results
import redis
try:
    redis_cache = redis.from_url(settings.REDIS_URL, decode_responses=True)
    redis_cache.ping()
except Exception as e:
    logger.warning(f"Analysis Service failed to connect to Redis cache: {e}. Running without cache.")
    redis_cache = None

class AnalysisService:
    def __init__(self, analysis_repo: AnalysisRepositoryPort, fact_search: FactSearchPort):
        self.analysis_repo = analysis_repo
        self.fact_search = fact_search

    def _generate_content_hash(self, content: str) -> str:
        return hashlib.sha256(content.strip().lower().encode("utf-8")).hexdigest()

    def submit_analysis(self, content: str, input_type: str, user_id: Optional[UUID] = None) -> Dict[str, Any]:
        content_hash = self._generate_content_hash(content)
        
        # Check cache
        cache_key = f"analysis:cache:{content_hash}"
        if redis_cache:
            try:
                cached_res = redis_cache.get(cache_key)
                if cached_res:
                    logger.info("Cache hit for content hash")
                    return json.loads(cached_res)
            except Exception as e:
                logger.error(f"Redis cache read error: {e}")

        # Create record in Database
        analysis = AnalysisMetadata(
            user_id=user_id,
            input_type=input_type,
            category="UNCERTAIN",
            confidence_score=0.0,
            reliability_score=0.0,
            input_hash=content_hash
        )
        analysis = self.analysis_repo.create_analysis(analysis)
        
        # Trigger Celery Task
        from app.adapters.celery_worker import run_ensemble_inference
        try:
            task = run_ensemble_inference.delay(str(analysis.id), content, input_type)
        except Exception as e:
            logger.warning(f"Celery queue connection failed: {e}. Executing inline for local dev fallback.")
            run_ensemble_inference(str(analysis.id), content, input_type)
        
        # Cache the task pending status
        if redis_cache:
            try:
                redis_cache.setex(
                    f"analysis:status:{analysis.id}",
                    3600, # 1 hour TTL
                    json.dumps({"status": "PENDING", "analysis_id": str(analysis.id)})
                )
            except Exception as e:
                logger.error(f"Redis status write error: {e}")
                
        return {
            "analysis_id": str(analysis.id),
            "status": "PENDING"
        }

    def get_analysis_status(self, analysis_id: Any) -> Dict[str, Any]:
        if isinstance(analysis_id, str):
            from uuid import UUID
            analysis_id = UUID(analysis_id)
        # Check status cache first
        status_key = f"analysis:status:{analysis_id}"
        if redis_cache:
            try:
                cached_status = redis_cache.get(status_key)
                if cached_status:
                    parsed = json.loads(cached_status)
                    if parsed.get("status") == "PENDING":
                        return parsed
            except Exception as e:
                logger.error(f"Redis status check error: {e}")

        # Load from PostgreSQL
        analysis = self.analysis_repo.get_analysis_by_id(analysis_id)
        if not analysis:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Analysis session not found."
            )

        # If it is still uncertain with default scores, it might still be running
        if analysis.category == "UNCERTAIN" and analysis.confidence_score == 0.0:
            return {"status": "PENDING", "analysis_id": str(analysis_id)}

        # Build full output
        explanation = analysis.explanation
        citations = analysis.citations
        
        ai_reasoning = {}
        if explanation and explanation.ai_reasoning_metadata:
            try:
                ai_reasoning = json.loads(explanation.ai_reasoning_metadata)
            except Exception:
                ai_reasoning = {"raw": explanation.ai_reasoning_metadata}

        result = {
            "status": "SUCCESS",
            "analysis_id": str(analysis.id),
            "input_type": analysis.input_type,
            "category": analysis.category,
            "confidence_score": analysis.confidence_score,
            "reliability_score": analysis.reliability_score,
            "analyzed_at": analysis.analyzed_at.isoformat(),
            "explanation": explanation.explanation_text if explanation else "No explanation generated.",
            "ai_reasoning": ai_reasoning,
            "citations": [
                {
                    "source_name": cite.source_name,
                    "source_url": cite.source_url,
                    "matched_text": cite.matched_text,
                    "similarity_score": cite.similarity_score
                } for cite in citations
            ]
        }

        # Cache completed result
        if redis_cache:
            try:
                redis_cache.setex(f"analysis:status:{analysis_id}", 86400, json.dumps(result)) # 24 hours status cache
                # Also cache the content hash mapping to retrieve it on redundant posts
                redis_cache.setex(f"analysis:cache:{analysis.input_hash}", 86400, json.dumps(result))
            except Exception as e:
                logger.error(f"Redis result cache write error: {e}")

        return result

    def get_history(self, user_id: Any) -> List[Dict[str, Any]]:
        if isinstance(user_id, str):
            from uuid import UUID
            user_id = UUID(user_id)
        records = self.analysis_repo.get_user_history(user_id)
        history = []
        for r in records:
            history.append({
                "analysis_id": str(r.id),
                "input_type": r.input_type,
                "category": r.category,
                "confidence_score": r.confidence_score,
                "reliability_score": r.reliability_score,
                "analyzed_at": r.analyzed_at.isoformat()
            })
        return history

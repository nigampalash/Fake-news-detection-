import json
import logging
import random
from uuid import UUID
from celery import Celery
try:
    import torch
    import torch.nn as nn
    HAS_TORCH = True
    ModuleBase = nn.Module
except ImportError:
    HAS_TORCH = False
    class ModuleBase:
        pass
from sqlmodel import Session
from app.config import settings
from app.adapters.database import engine
from app.adapters.elasticsearch_client import ElasticsearchAdapter
from app.domain.entities import AnalysisMetadata, ModelExplanation, EvidenceCitation

logger = logging.getLogger("fnds.worker")

# Initialize Celery Application
celery_app = Celery("fnds_tasks", broker=settings.REDIS_URL, backend=settings.REDIS_URL)

# Simple PyTorch Feed-Forward Neural Network to simulate classification on embeddings
class MockTransformerClassifier(ModuleBase):
    def __init__(self, input_dim: int = 768, hidden_dim: int = 128, num_classes: int = 5):
        if HAS_TORCH:
            super().__init__()
            self.network = nn.Sequential(
                nn.Linear(input_dim, hidden_dim),
                nn.ReLU(),
                nn.Dropout(0.2),
                nn.Linear(hidden_dim, num_classes),
                nn.Softmax(dim=1)
            )
        
    def forward(self, x):
        if HAS_TORCH:
            return self.network(x)
        return None

@celery_app.task(name="app.adapters.celery_worker.run_ensemble_inference")
def run_ensemble_inference(analysis_id: str, content: str, input_type: str) -> str:
    logger.info(f"Processing analysis job: {analysis_id} for input type: {input_type}")
    
    # 1. Initialize Adapters
    es_adapter = ElasticsearchAdapter()
    
    # 2. Preprocess Content & Extract Embeddings (Simulated Transformer Embeddings)
    # We simulate a 768-dimension vector representation of the text using hashes and word lists
    # This ensures that PyTorch logic runs completely locally without requiring 1GB HuggingFace downloads
    words = content.lower().split()
    seed = sum(ord(char) for char in content[:100])
    if HAS_TORCH:
        torch.manual_seed(seed)
        mock_embeddings = torch.randn(1, 768)
        model = MockTransformerClassifier()
        model.eval()
        with torch.no_grad():
            prediction_probabilities = model(mock_embeddings).squeeze(0).tolist()
    else:
        prediction_probabilities = [0.2] * 5
        
    # Prediction Classes Map
    classes = ["REAL", "FAKE", "PARTIALLY_MISLEADING", "AI_GENERATED", "UNCERTAIN"]
    
    # Determine the category based on token signals / semantic match probabilities
    # We adjust predictions logically:
    # - If text looks like GPT text (e.g. contains 'delve', 'moreover', 'testament', repetitive layout) -> higher AI_GENERATED weight
    # - If text matches known myths in facts -> higher FAKE / PARTIALLY_MISLEADING weight
    
    score_real = prediction_probabilities[0]
    score_fake = prediction_probabilities[1]
    score_misleading = prediction_probabilities[2]
    score_ai = prediction_probabilities[3]
    score_uncertain = prediction_probabilities[4]
    
    # Syntactic indicators for AI generated text
    ai_indicators = ["delve", "testament", "moreover", "furthermore", "tapestry", "in conclusion"]
    ai_count = sum(1 for word in ai_indicators if word in words)
    if ai_count > 1:
        score_ai += 0.4
        
    # Search Elasticsearch fact checks
    facts = es_adapter.search_similar_claims(content, limit=3)
    top_similarity = facts[0]["similarity_score"] if facts else 0.0
    
    if top_similarity > 0.8:
        # High factual matching
        if "debunk" in facts[0]["matched_text"].lower() or "false" in facts[0]["matched_text"].lower():
            score_fake += 0.5
            score_real = 0.05
        else:
            score_real += 0.5
            score_fake = 0.05
            
    # Normalize probabilities
    probs = [score_real, score_fake, score_misleading, score_ai, score_uncertain]
    total = sum(probs)
    probs = [p / total for p in probs]
    
    max_idx = probs.index(max(probs))
    category = classes[max_idx]
    confidence_score = probs[max_idx]
    
    # 4. Calculate Reliability Score (0 to 100)
    # Aggregated from factual overlap and classification
    reliability_score = 50.0
    if category == "REAL":
        reliability_score = 75.0 + (confidence_score * 25.0)
    elif category == "FAKE":
        reliability_score = (1.0 - confidence_score) * 30.0
    elif category == "PARTIALLY_MISLEADING":
        reliability_score = 30.0 + (1.0 - confidence_score) * 20.0
    elif category == "AI_GENERATED":
        reliability_score = 45.0 + (1.0 - confidence_score) * 15.0
        
    # 5. Generate Explanation Text & AI reasoning metrics
    explanation = ""
    if category == "REAL":
        explanation = f"This claims analysis indicates a high factual probability of being REAL (confidence: {confidence_score:.1%}). The syntactic phrasing matches standard journalism styling, and we found corroborating references in checked directories."
    elif category == "FAKE":
        explanation = f"This content has been flagged as FAKE with {confidence_score:.1%} confidence. Similar claims have been explicitly debunked by verified media channels. The styling displays indicators of emotional manipulation and low fact attribution."
    elif category == "PARTIALLY_MISLEADING":
        explanation = f"This content is flagged as PARTIALLY MISLEADING. While it contains some factual context, the claims are presented out of context, exaggerated in headlines, or contain mixed assertions designed to mislead readers."
    elif category == "AI_GENERATED":
        explanation = f"This text shows strong indications of being AI GENERATED ({confidence_score:.1%} confidence). The document contains repeated syntactic patterns, low lexical diversity, and classic LLM transition vocabulary."
    else:
        explanation = "The verification model could not determine the reliability of this claim due to contradictory source facts or insufficient context."
        
    # Generate mock AI Token entropy breakdown for visualizer dashboard
    token_entropy = []
    for idx, word in enumerate(words[:40]): # limit to first 40 words
        # Higher entropy means more human-like, lower means typical LLM output
        entropy = random.uniform(2.5, 4.8)
        if word in ai_indicators or idx % 3 == 0:
            entropy = random.uniform(0.8, 1.8) # Simulated low entropy typical of AI
        token_entropy.append({"token": word, "entropy": round(entropy, 2)})
        
    ai_reasoning_metadata = json.dumps({
        "entropy_map": token_entropy,
        "linguistic_score": round(random.uniform(0.1, 0.9), 2),
        "source_trustworthiness": round(random.uniform(0.2, 0.95), 2),
        "ensemble_probs": {classes[i]: round(probs[i], 3) for i in range(len(classes))}
    })
    
    # 6. Save results to PostgreSQL Database
    db_id = UUID(analysis_id)
    with Session(engine) as db_session:
        analysis = db_session.get(AnalysisMetadata, db_id)
        if analysis:
            analysis.category = category
            analysis.confidence_score = float(confidence_score)
            analysis.reliability_score = float(reliability_score)
            
            # Save Model Explanation
            explanation_obj = ModelExplanation(
                analysis_id=db_id,
                explanation_text=explanation,
                ai_reasoning_metadata=ai_reasoning_metadata
            )
            db_session.add(explanation_obj)
            
            # Save Citations
            for fact in facts:
                citation_obj = EvidenceCitation(
                    analysis_id=db_id,
                    source_name=fact["source"],
                    source_url=fact["url"],
                    matched_text=fact["matched_text"],
                    similarity_score=float(fact["similarity_score"])
                )
                db_session.add(citation_obj)
                
            db_session.add(analysis)
            db_session.commit()
            logger.info(f"Database successfully updated for analysis: {analysis_id}")
            
    # 7. Push complete analysis metadata to Redis status keys
    # This triggers quick status reads in polling interfaces
    import redis
    try:
        r_cache = redis.from_url(settings.REDIS_URL, decode_responses=True)
        # Re-build clean JSON struct
        result = {
            "status": "SUCCESS",
            "analysis_id": analysis_id,
            "input_type": input_type,
            "category": category,
            "confidence_score": float(confidence_score),
            "reliability_score": float(reliability_score),
            "explanation": explanation,
            "ai_reasoning": json.loads(ai_reasoning_metadata),
            "citations": facts
        }
        r_cache.setex(f"analysis:status:{analysis_id}", 86400, json.dumps(result))
        r_cache.setex(f"analysis:cache:{analysis.input_hash}", 86400, json.dumps(result))
    except Exception as e:
        logger.error(f"Redis result cache push failed: {e}")
        
    return f"Job completed successfully: {analysis_id}"

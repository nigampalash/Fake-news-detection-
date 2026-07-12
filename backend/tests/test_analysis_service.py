import pytest
from uuid import uuid4
from app.services.analysis import AnalysisService
from app.domain.entities import AnalysisMetadata
from app.domain.ports import AnalysisRepositoryPort, FactSearchPort

class MockAnalysisRepository(AnalysisRepositoryPort):
    def __init__(self):
        self.analyses = {}
        self.history = {}
        
    def create_analysis(self, analysis):
        self.analyses[analysis.id] = analysis
        if analysis.user_id:
            if analysis.user_id not in self.history:
                self.history[analysis.user_id] = []
            self.history[analysis.user_id].append(analysis)
        return analysis
        
    def get_analysis_by_id(self, analysis_id):
        return self.analyses.get(analysis_id)
        
    def get_user_history(self, user_id, limit=50):
        return self.history.get(user_id, [])[:limit]

class MockFactSearch(FactSearchPort):
    def search_similar_claims(self, text, limit=5):
        return [
            {
                "claim": "Claim matched text",
                "source": "FactCheck Organization",
                "url": "https://factcheck.org/ref",
                "matched_text": "Factual debunk response text",
                "similarity_score": 0.85
            }
        ]
        
    def index_fact_claim(self, doc_id, claim, source, url):
        pass

def test_submit_and_get_analysis():
    repo = MockAnalysisRepository()
    fact_search = MockFactSearch()
    service = AnalysisService(repo, fact_search)
    
    # Test submission
    user_id = uuid4()
    content = "Some news headline about COVID-19 microchips"
    
    # Note: Triggering submit_analysis will call celery worker delay, which we mock/ignore 
    # to test logic within the service layer.
    
    # Let's mock delay on task to prevent runtime Celery calls during tests
    from app.adapters.celery_worker import run_ensemble_inference
    
    class MockTask:
        id = "mock-task-uuid"
        def delay(self, *args, **kwargs):
            return self
            
    # Swap out delay method
    original_delay = run_ensemble_inference.delay
    run_ensemble_inference.delay = lambda *args, **kwargs: MockTask()
    
    try:
        res = service.submit_analysis(content, "HEADLINE", user_id)
        assert res["status"] == "PENDING"
        analysis_id = res["analysis_id"]
        assert analysis_id is not None
        
        # Test status fetch (should return pending because database state is default uncertain)
        status_res = service.get_analysis_status(analysis_id)
        assert status_res["status"] == "PENDING"
    finally:
        # Restore delay method
        run_ensemble_inference.delay = original_delay

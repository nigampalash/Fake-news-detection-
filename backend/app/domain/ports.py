from abc import ABC, abstractmethod
from typing import Optional, List, Dict, Any
from uuid import UUID
from app.domain.entities import User, UserSession, AnalysisMetadata

class UserRepositoryPort(ABC):
    @abstractmethod
    def get_by_id(self, user_id: UUID) -> Optional[User]:
        pass
        
    @abstractmethod
    def get_by_email(self, email: str) -> Optional[User]:
        pass
        
    @abstractmethod
    def create(self, user: User) -> User:
        pass
        
    @abstractmethod
    def update(self, user: User) -> User:
        pass

class SessionRepositoryPort(ABC):
    @abstractmethod
    def create_session(self, session: UserSession) -> UserSession:
        pass
        
    @abstractmethod
    def get_session(self, token_hash: str) -> Optional[UserSession]:
        pass
        
    @abstractmethod
    def delete_session(self, token_hash: str) -> None:
        pass

class AnalysisRepositoryPort(ABC):
    @abstractmethod
    def create_analysis(self, analysis: AnalysisMetadata) -> AnalysisMetadata:
        pass
        
    @abstractmethod
    def get_analysis_by_id(self, analysis_id: UUID) -> Optional[AnalysisMetadata]:
        pass
        
    @abstractmethod
    def get_user_history(self, user_id: UUID, limit: int = 50) -> List[AnalysisMetadata]:
        pass

class FactSearchPort(ABC):
    @abstractmethod
    def search_similar_claims(self, text: str, limit: int = 5) -> List[Dict[str, Any]]:
        pass
        
    @abstractmethod
    def index_fact_claim(self, doc_id: str, claim: str, source: str, url: str) -> None:
        pass

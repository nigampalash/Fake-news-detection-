from typing import Optional, List
from uuid import UUID
from sqlmodel import SQLModel, create_engine, Session, select
from app.config import settings
from app.domain.entities import User, UserSession, AnalysisMetadata, ModelExplanation, EvidenceCitation
from app.domain.ports import UserRepositoryPort, SessionRepositoryPort, AnalysisRepositoryPort

# Database engine initialization
engine = create_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args={"sslmode": "disable"} if settings.DATABASE_URL.startswith("postgresql") else {}
)

def init_db():
    # Implicitly creates all tables mapped by SQLModel in the database
    SQLModel.metadata.create_all(engine)

def get_db_session():
    with Session(engine) as session:
        yield session

class SQLAlchemyUserRepository(UserRepositoryPort):
    def __init__(self, session: Session):
        self.session = session
        
    def get_by_id(self, user_id: UUID) -> Optional[User]:
        return self.session.get(User, user_id)
        
    def get_by_email(self, email: str) -> Optional[User]:
        statement = select(User).where(User.email == email)
        return self.session.exec(statement).first()
        
    def create(self, user: User) -> User:
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user
        
    def update(self, user: User) -> User:
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user

class SQLAlchemySessionRepository(SessionRepositoryPort):
    def __init__(self, session: Session):
        self.session = session
        
    def create_session(self, user_session: UserSession) -> UserSession:
        self.session.add(user_session)
        self.session.commit()
        self.session.refresh(user_session)
        return user_session
        
    def get_session(self, token_hash: str) -> Optional[UserSession]:
        statement = select(UserSession).where(UserSession.token_hash == token_hash)
        return self.session.exec(statement).first()
        
    def delete_session(self, token_hash: str) -> None:
        statement = select(UserSession).where(UserSession.token_hash == token_hash)
        sess = self.session.exec(statement).first()
        if sess:
            self.session.delete(sess)
            self.session.commit()

class SQLAlchemyAnalysisRepository(AnalysisRepositoryPort):
    def __init__(self, session: Session):
        self.session = session
        
    def create_analysis(self, analysis: AnalysisMetadata) -> AnalysisMetadata:
        self.session.add(analysis)
        self.session.commit()
        self.session.refresh(analysis)
        return analysis
        
    def get_analysis_by_id(self, analysis_id: UUID) -> Optional[AnalysisMetadata]:
        analysis = self.session.get(AnalysisMetadata, analysis_id)
        if analysis:
            # Force lazy load triggers if required (clean relational links)
            _ = analysis.explanation
            _ = analysis.citations
        return analysis
        
    def get_user_history(self, user_id: UUID, limit: int = 50) -> List[AnalysisMetadata]:
        statement = select(AnalysisMetadata).where(AnalysisMetadata.user_id == user_id).order_by(AnalysisMetadata.analyzed_at.desc()).limit(limit)
        results = self.session.exec(statement).all()
        # Force load relationships
        for item in results:
            _ = item.explanation
            _ = item.citations
        return list(results)

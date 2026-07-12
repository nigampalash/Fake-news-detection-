from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship

class UserBase(SQLModel):
    email: str = Field(index=True, unique=True)
    is_verified: bool = Field(default=False)
    status: str = Field(default="active") # active, suspended

class User(UserBase, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    password_hash: str
    mfa_secret: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    sessions: List["UserSession"] = Relationship(back_populates="user")
    analyses: List["AnalysisMetadata"] = Relationship(back_populates="user")

class UserSession(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id", index=True)
    token_hash: str = Field(index=True, unique=True)
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime
    
    user: User = Relationship(back_populates="sessions")

class AnalysisMetadata(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: Optional[UUID] = Field(default=None, foreign_key="user.id", index=True, nullable=True)
    input_type: str = Field(default="ARTICLE") # ARTICLE, HEADLINE, URL, SOCIAL
    category: str = Field(default="UNCERTAIN") # REAL, FAKE, MISLEADING, AI_GEN, UNCERTAIN
    confidence_score: float = Field(default=0.0)
    reliability_score: float = Field(default=0.0)
    input_hash: str = Field(index=True)
    analyzed_at: datetime = Field(default_factory=datetime.utcnow)
    
    user: Optional[User] = Relationship(back_populates="analyses")
    explanation: Optional["ModelExplanation"] = Relationship(back_populates="analysis")
    citations: List["EvidenceCitation"] = Relationship(back_populates="analysis")

class ModelExplanation(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    analysis_id: UUID = Field(foreign_key="analysismetadata.id", unique=True, index=True)
    explanation_text: str
    ai_reasoning_metadata: str # JSON-serialized string of token highlights, embeddings drift, etc.
    
    analysis: AnalysisMetadata = Relationship(back_populates="explanation")

class EvidenceCitation(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    analysis_id: UUID = Field(foreign_key="analysismetadata.id", index=True)
    source_url: str
    source_name: str
    matched_text: str
    similarity_score: float
    
    analysis: AnalysisMetadata = Relationship(back_populates="citations")

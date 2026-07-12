import logging
from typing import Optional, List, Dict, Any
from uuid import UUID
from fastapi import APIRouter, Depends, Response, Request, HTTPException, status, Cookie
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlmodel import Session
from pydantic import BaseModel, EmailStr, Field

from app.adapters.database import get_db_session, SQLAlchemyUserRepository, SQLAlchemySessionRepository, SQLAlchemyAnalysisRepository
from app.adapters.elasticsearch_client import ElasticsearchAdapter
from app.services.auth import AuthService
from app.services.analysis import AnalysisService
from app.middleware.security import sanitize_input_text, sanitize_url, verify_recaptcha

logger = logging.getLogger("fnds.routes")
router = APIRouter(prefix="/api/v1")
security_bearer = HTTPBearer(auto_error=False)

# Pydantic Schemas for Requests & Responses
class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=64)

class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str

class AnalysisRequest(BaseModel):
    content: str = Field(min_length=5, max_length=50000)
    input_type: str = Field(default="ARTICLE") # ARTICLE, HEADLINE, URL, SOCIAL
    recaptcha_token: Optional[str] = "mock_token"

# Dependency Helpers
def get_auth_service(session: Session = Depends(get_db_session)) -> AuthService:
    user_repo = SQLAlchemyUserRepository(session)
    session_repo = SQLAlchemySessionRepository(session)
    return AuthService(user_repo, session_repo)

def get_analysis_service(session: Session = Depends(get_db_session)) -> AnalysisService:
    analysis_repo = SQLAlchemyAnalysisRepository(session)
    fact_search = ElasticsearchAdapter()
    return AnalysisService(analysis_repo, fact_search)

async def get_current_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
    auth_srv: AuthService = Depends(get_auth_service)
) -> UUID:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization token missing or invalid format."
        )
    return auth_srv.verify_access_token(credentials.credentials)


# --- AUTHENTICATION ENDPOINTS ---

@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
async def register(req: UserRegisterRequest, auth_srv: AuthService = Depends(get_auth_service)):
    user = auth_srv.register_user(req.email, req.password)
    return {"message": "Registration successful. Please login.", "user_id": str(user.id)}

@router.post("/auth/login")
async def login(
    req: UserLoginRequest,
    response: Response,
    request: Request,
    auth_srv: AuthService = Depends(get_auth_service)
):
    user = auth_srv.authenticate_user(req.email, req.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )
        
    ip = request.client.host if request.client else None
    agent = request.headers.get("user-agent")
    
    access_token = auth_srv.create_access_token(user.id)
    refresh_token = auth_srv.create_refresh_token(user.id, ip, agent)
    
    # Set Refresh Token in Secure HttpOnly Cookie
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True, # Production-ready HTTPS only
        samesite="strict",
        path="/api/v1/auth",
        max_age=7 * 24 * 3600 # 7 days
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "email": user.email
    }

@router.post("/auth/refresh")
async def refresh(
    request: Request,
    response: Response,
    refresh_token: Optional[str] = Cookie(None),
    auth_srv: AuthService = Depends(get_auth_service)
):
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token cookie missing."
        )
        
    ip = request.client.host if request.client else None
    agent = request.headers.get("user-agent")
    
    new_access, new_refresh = auth_srv.refresh_session(refresh_token, ip, agent)
    
    response.set_cookie(
        key="refresh_token",
        value=new_refresh,
        httponly=True,
        secure=True,
        samesite="strict",
        path="/api/v1/auth",
        max_age=7 * 24 * 3600
    )
    
    return {
        "access_token": new_access,
        "token_type": "bearer"
    }

@router.post("/auth/logout")
async def logout(response: Response, refresh_token: Optional[str] = Cookie(None), auth_srv: AuthService = Depends(get_auth_service)):
    if refresh_token:
        auth_srv.logout_session(refresh_token)
    response.delete_cookie(key="refresh_token", path="/api/v1/auth")
    return {"message": "Logged out successfully."}


# --- INGESTION & ANALYSIS ENDPOINTS ---

@router.post("/analyze")
async def analyze_claim(
    req: AnalysisRequest,
    user_id: UUID = Depends(get_current_user_id),
    analysis_srv: AnalysisService = Depends(get_analysis_service)
):
    # Verify reCAPTCHA token for bot protection
    if not await verify_recaptcha(req.recaptcha_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bot activity flagged or reCAPTCHA verification failed."
        )

    # Sanitize content based on input format
    sanitized_content = ""
    if req.input_type == "URL":
        sanitized_content = sanitize_url(req.content)
    else:
        sanitized_content = sanitize_input_text(req.content)

    if not sanitized_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Claim content is empty after sanitization."
        )

    # Submit analysis task
    task_info = analysis_srv.submit_analysis(
        content=sanitized_content,
        input_type=req.input_type,
        user_id=user_id
    )
    return task_info

@router.get("/analyze/status/{analysis_id}")
async def get_status(
    analysis_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    analysis_srv: AnalysisService = Depends(get_analysis_service)
):
    # Verify job status and return classification metrics
    return analysis_srv.get_analysis_status(analysis_id)

@router.get("/user/history")
async def get_user_history(
    user_id: UUID = Depends(get_current_user_id),
    analysis_srv: AnalysisService = Depends(get_analysis_service)
):
    return analysis_srv.get_history(user_id)


# --- GENERAL LIFECYCLE ENDPOINTS ---

@router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Fake News Detection System API"}

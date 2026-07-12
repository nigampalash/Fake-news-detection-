import logging
from datetime import datetime, timedelta
from typing import Optional, Tuple
from uuid import UUID
import jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status
from app.config import settings
from app.domain.entities import User, UserSession
from app.domain.ports import UserRepositoryPort, SessionRepositoryPort

logger = logging.getLogger("fnds.auth")

# CryptContext setup for Argon2id hashing
pwd_context = CryptContext(
    schemes=["argon2", "bcrypt"],
    default="argon2",
    argon2__memory_cost=65536,
    argon2__time_cost=3,
    argon2__parallelism=4
)

class AuthService:
    def __init__(self, user_repo: UserRepositoryPort, session_repo: SessionRepositoryPort):
        self.user_repo = user_repo
        self.session_repo = session_repo

    def hash_password(self, password: str) -> str:
        return pwd_context.hash(password)

    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        try:
            return pwd_context.verify(plain_password, hashed_password)
        except Exception as e:
            logger.error(f"Password verification failed: {e}")
            return False

    def create_access_token(self, user_id: UUID) -> str:
        from uuid import uuid4
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        payload = {
            "sub": str(user_id),
            "exp": expire,
            "type": "access",
            "jti": str(uuid4())
        }
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    def create_refresh_token(self, user_id: UUID, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> str:
        from uuid import uuid4
        expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        payload = {
            "sub": str(user_id),
            "exp": expire,
            "type": "refresh",
            "jti": str(uuid4())
        }
        token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
        
        # Hash token for database storage
        import hashlib
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        
        session = UserSession(
            user_id=user_id,
            token_hash=token_hash,
            ip_address=ip_address,
            user_agent=user_agent,
            expires_at=expire
        )
        self.session_repo.create_session(session)
        return token

    def authenticate_user(self, email: str, plain_password: str) -> Optional[User]:
        user = self.user_repo.get_by_email(email)
        if not user:
            return None
        if user.status != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is suspended or inactive."
            )
        if not self.verify_password(plain_password, user.password_hash):
            return None
        return user

    def register_user(self, email: str, plain_password: str) -> User:
        existing = self.user_repo.get_by_email(email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is already registered."
            )
        
        hashed = self.hash_password(plain_password)
        user = User(
            email=email,
            password_hash=hashed,
            is_verified=False,
            status="active"
        )
        return self.user_repo.create(user)

    def verify_access_token(self, token: str) -> UUID:
        try:
            payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
            if payload.get("type") != "access":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token type."
                )
            user_id = payload.get("sub")
            if not user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Subject not found in token."
                )
            return UUID(user_id)
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired."
            )
        except (jwt.InvalidTokenError, ValueError) as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Token parse error: {e}"
            )

    def refresh_session(self, refresh_token: str, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Tuple[str, str]:
        try:
            payload = jwt.decode(refresh_token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
            if payload.get("type") != "refresh":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token type."
                )
            user_id_str = payload.get("sub")
            if not user_id_str:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Subject not found in token."
                )
            user_id = UUID(user_id_str)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token signature."
            )

        import hashlib
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        
        # Verify hash matches database
        session = self.session_repo.get_session(token_hash)
        if not session or session.expires_at < datetime.utcnow():
            self.session_repo.delete_session(token_hash)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token is expired or revoked."
            )
            
        # Revoke old session and generate new session pair (Token Rotation)
        self.session_repo.delete_session(token_hash)
        new_access = self.create_access_token(user_id)
        new_refresh = self.create_refresh_token(user_id, ip_address, user_agent)
        return new_access, new_refresh

    def logout_session(self, refresh_token: str) -> None:
        import hashlib
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        self.session_repo.delete_session(token_hash)

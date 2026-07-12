import pytest
from uuid import uuid4
from datetime import datetime, timedelta
from app.services.auth import AuthService
from app.domain.entities import User, UserSession
from app.domain.ports import UserRepositoryPort, SessionRepositoryPort

class MockUserRepository(UserRepositoryPort):
    def __init__(self):
        self.users = {}
        
    def get_by_id(self, user_id):
        return self.users.get(user_id)
        
    def get_by_email(self, email):
        for user in self.users.values():
            if user.email == email:
                return user
        return None
        
    def create(self, user):
        self.users[user.id] = user
        return user
        
    def update(self, user):
        self.users[user.id] = user
        return user

class MockSessionRepository(SessionRepositoryPort):
    def __init__(self):
        self.sessions = {}
        
    def create_session(self, session):
        self.sessions[session.token_hash] = session
        return session
        
    def get_session(self, token_hash):
        return self.sessions.get(token_hash)
        
    def delete_session(self, token_hash):
        if token_hash in self.sessions:
            del self.sessions[token_hash]

def test_register_and_authenticate():
    user_repo = MockUserRepository()
    session_repo = MockSessionRepository()
    auth_service = AuthService(user_repo, session_repo)
    
    # Test Registration
    email = "test@company.com"
    password = "secure_password_123"
    user = auth_service.register_user(email, password)
    
    assert user.email == email
    assert user.is_verified is False
    assert user.status == "active"
    assert auth_service.verify_password(password, user.password_hash) is True
    
    # Test Authenticate User
    authenticated = auth_service.authenticate_user(email, password)
    assert authenticated is not None
    assert authenticated.id == user.id
    
    # Test Authenticate Invalid User
    assert auth_service.authenticate_user(email, "wrong_pass") is None
    assert auth_service.authenticate_user("fake@email.com", password) is None

def test_jwt_generation_and_verification():
    user_repo = MockUserRepository()
    session_repo = MockSessionRepository()
    auth_service = AuthService(user_repo, session_repo)
    
    user_id = uuid4()
    
    # Access Token Verification
    access_token = auth_service.create_access_token(user_id)
    verified_id = auth_service.verify_access_token(access_token)
    assert verified_id == user_id
    
    # Refresh Session Rotation
    refresh_token = auth_service.create_refresh_token(user_id, "127.0.0.1", "TestAgent")
    new_access, new_refresh = auth_service.refresh_session(refresh_token, "127.0.0.1", "TestAgent")
    
    assert new_access != access_token
    assert new_refresh != refresh_token
    assert auth_service.verify_access_token(new_access) == user_id

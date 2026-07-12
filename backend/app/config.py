import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    ENVIRONMENT: str = Field(default="development", validation_alias="ENVIRONMENT")
    
    # Database Configurations
    DATABASE_URL: str = Field(
        default="postgresql://postgres:postgres_secure_pass@localhost:5432/fnds_db",
        validation_alias="DATABASE_URL"
    )
    
    # Redis Configuration
    REDIS_URL: str = Field(
        default="redis://:redis_secure_pass@localhost:6379/0",
        validation_alias="REDIS_URL"
    )
    
    # Elasticsearch Configuration
    ELASTICSEARCH_URL: str = Field(
        default="http://localhost:9200",
        validation_alias="ELASTICSEARCH_URL"
    )
    
    # JWT Keys
    JWT_SECRET_KEY: str = Field(
        default="jwt_super_secret_signing_key_512bits_for_local_debugging_purposes",
        validation_alias="JWT_SECRET_KEY"
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Security Configurations
    RECAPTCHA_SECRET_KEY: str = Field(
        default="recaptcha_mock_secret_key",
        validation_alias="RECAPTCHA_SECRET_KEY"
    )
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

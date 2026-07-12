import logging
import sys
import structlog
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.adapters.database import init_db
from app.controllers.routes import router
from app.middleware.security import SecurityHeadersMiddleware, RedisRateLimitMiddleware

# Configure Structured Logging
structlog.configure(
    processors=[
        structlog.processors.TimeStamper(),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.JSONRenderer()
    ],
    wrapper_class=structlog.make_filtering_bound_logger(logging.INFO),
    context_class=dict,
    logger_factory=structlog.PrintLoggerFactory(),
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

# Create FastAPI app instance
app = FastAPI(
    title="Fake News Detection System",
    description="Enterprise-grade AI-powered truth engine API.",
    version="1.0.0",
    docs_url="/api/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url=None
)

# CORS configurations
origins = [
    "http://localhost",
    "http://localhost:3000",
    "https://localhost",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# Custom Security & Rate Limiting Middlewares
app.add_middleware(RedisRateLimitMiddleware)
app.add_middleware(SecurityHeadersMiddleware)

# Startup DB Initialization
@app.on_event("startup")
def on_startup():
    logger.info("Bootstrapping database tables...")
    try:
        init_db()
        logger.info("Database schemas created successfully.")
    except Exception as e:
        logger.critical("Database initialization failed", error=str(e))
        sys.exit(1)

# Global Exception Handler overrides
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled global exception occurred", path=request.url.path, error=str(exc))
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error_code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected error occurred on the server. Please try again later."
        }
    )

# Basic Health check directly on app for fast response
@app.get("/health")
def health():
    return {"status": "UP"}

# Include REST routes
app.include_router(router)

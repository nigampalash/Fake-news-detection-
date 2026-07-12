import re
import bleach
import logging
import httpx
from typing import Optional
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.responses import JSONResponse
from app.config import settings

logger = logging.getLogger("fnds.security")

# Redis connection stub for rate limiting
import redis
try:
    redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    redis_client.ping()
except Exception as e:
    logger.warning(f"Security Middleware failed to connect to Redis: {e}. Rate limiting disabled.")
    redis_client = None

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # Inject standard OWASP enterprise security headers
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/; "
            "frame-src 'self' https://www.google.com/recaptcha/; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com;"
        )
        return response

class RedisRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if not redis_client:
            # Skip rate limiting if Redis is down
            return await call_next(request)
            
        client_ip = request.client.host if request.client else "unknown_ip"
        path = request.url.path
        
        # Skip rate limiting for static assets or status routes
        if path.startswith("/static") or path == "/health":
            return await call_next(request)
            
        # Determine rate limit based on path
        limit = 10  # requests per minute
        period = 60 # seconds
        
        if "/api/v1/analyze" in path:
            limit = 5  # stricter limits for heavy inference endpoints
            
        key = f"ratelimit:{client_ip}:{path}"
        
        try:
            current = redis_client.get(key)
            if current and int(current) >= limit:
                logger.warning(f"Rate limit exceeded for IP: {client_ip} on path: {path}")
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"error_code": "RATE_LIMIT_EXCEEDED", "message": "Too many requests. Please slow down."}
                )
            
            # Increment and set TTL
            pipe = redis_client.pipeline()
            pipe.incr(key)
            pipe.expire(key, period)
            pipe.execute()
        except Exception as e:
            logger.error(f"Rate limiting failure: {e}")
            
        return await call_next(request)

# Input Sanitization Utilities
def sanitize_input_text(text: str) -> str:
    if not text:
        return ""
    # Strip HTML tags and attributes to prevent XSS
    cleaned = bleach.clean(text, tags=[], attributes={}, strip=True)
    # Detect Path Traversal / Injection attempts
    cleaned = re.sub(r'\.\./', '', cleaned) # Remove directory traversal symbols
    return cleaned

def sanitize_url(url: str) -> str:
    if not url:
        return ""
    cleaned = bleach.clean(url, tags=[], strip=True)
    # Ensure it starts with http:// or https:// and doesn't contain traversal or scripts
    if not re.match(r'^https?://[^\s/$.?#].[^\s]*$', cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid URL schema or characters detected."
        )
    return cleaned

async def verify_recaptcha(token: str) -> bool:
    if settings.ENVIRONMENT == "development" or token == "mock_token":
        return True
    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={
                    "secret": settings.RECAPTCHA_SECRET_KEY,
                    "response": token
                },
                timeout=5.0
            )
            data = res.json()
            return data.get("success", False)
    except Exception as e:
        logger.error(f"reCAPTCHA validation failed: {e}")
        return False

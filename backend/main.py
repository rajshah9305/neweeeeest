#!/usr/bin/env python3
"""
Enhanced FastAPI-based UI Design Studio Backend
Advanced security, rate limiting, and real-time processing
"""

import os
import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
import json

from fastapi import FastAPI, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from fastapi.requests import Request
import uvicorn
from pydantic import BaseModel, Field, validator
import redis
from redis.asyncio import Redis
import jwt
from passlib.context import CryptContext
import httpx
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
import structlog

# Import our services
from services.cerebras_client import CerebrasClient
from services.crewai_orchestrator import CrewAIOrchestrator
from services.rate_limiter import AdvancedRateLimiter
from services.auth_manager import AuthManager
from services.websocket_manager import WebSocketManager
from services.monitoring import MonitoringService
from database.connection import DatabaseManager
from models.schemas import (
    ProjectCreate, ProjectResponse, PreviewResponse, AgentResponse,
    ChatMessageCreate, ChatMessageResponse, GenerationRequest,
    UserCreate, UserLogin, TokenResponse, AgentUpdate
)

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer()
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

# Configuration
class Settings:
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-super-secret-key-change-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5000",
        "https://yourdomain.com"
    ]
    
    # Rate Limiting
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_BURST: int = 10
    
    # Cerebras API
    CEREBRAS_API_KEY: str = os.getenv("CEREBRAS_API_KEY", "csk-fd9554wf4jdn99yd8wd5j3cyhcwmn53f8vt8nwn9h5449ek5")
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://user:password@localhost/ui_studio")
    
    # Monitoring
    ENABLE_MONITORING: bool = os.getenv("ENABLE_MONITORING", "true").lower() == "true"
    SENTRY_DSN: Optional[str] = os.getenv("SENTRY_DSN")

settings = Settings()

# Initialize services
redis_client: Optional[Redis] = None
limiter = Limiter(key_func=get_remote_address)
auth_manager = AuthManager(settings.SECRET_KEY, settings.ALGORITHM)
websocket_manager = WebSocketManager()
monitoring_service = MonitoringService() if settings.ENABLE_MONITORING else None
db_manager = DatabaseManager(settings.DATABASE_URL)

# Pydantic models for request/response
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
    version: str = "2.1.0"
    services: Dict[str, str]

class ErrorResponse(BaseModel):
    error: str
    detail: str
    timestamp: datetime
    request_id: str

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    logger.info("Starting UI Design Studio Backend")
    
    # Initialize Redis
    global redis_client
    redis_client = Redis.from_url(settings.REDIS_URL, decode_responses=True)
    await redis_client.ping()
    logger.info("Redis connected successfully")
    
    # Initialize database
    await db_manager.initialize()
    logger.info("Database initialized successfully")
    
    # Initialize monitoring
    if monitoring_service:
        await monitoring_service.initialize()
        logger.info("Monitoring service initialized")
    
    yield
    
    # Shutdown
    logger.info("Shutting down UI Design Studio Backend")
    if redis_client:
        await redis_client.close()
    await db_manager.close()

# Create FastAPI app
app = FastAPI(
    title="UI Design Studio API",
    description="Next-generation UI design studio with AI orchestration",
    version="2.1.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

# Add middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["localhost", "127.0.0.1", "*.yourdomain.com"]
)

app.add_middleware(SlowAPIMiddleware)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security
security = HTTPBearer()

# Rate limiting decorator
def rate_limit(requests: int = 60, window: int = 60):
    def decorator(func):
        return limiter.limit(f"{requests}/{window}minute")(func)
    return decorator

# Authentication dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user"""
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return user_id
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

# Error handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=exc.detail,
            detail=str(exc.detail),
            timestamp=datetime.utcnow(),
            request_id=request.headers.get("X-Request-ID", "unknown")
        ).dict()
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(
            error="Internal Server Error",
            detail="An unexpected error occurred",
            timestamp=datetime.utcnow(),
            request_id=request.headers.get("X-Request-ID", "unknown")
        ).dict()
    )

# Health check endpoint
@app.get("/api/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint with service status"""
    services = {
        "database": "healthy" if await db_manager.is_healthy() else "unhealthy",
        "redis": "healthy" if redis_client and await redis_client.ping() else "unhealthy",
        "cerebras": "healthy" if settings.CEREBRAS_API_KEY else "unhealthy"
    }
    
    return HealthResponse(
        status="healthy" if all(s == "healthy" for s in services.values()) else "degraded",
        timestamp=datetime.utcnow(),
        services=services
    )

# Authentication endpoints
@app.post("/api/auth/register", response_model=TokenResponse)
@rate_limit(requests=5, window=60)  # 5 registrations per minute
async def register(user_data: UserCreate):
    """Register a new user"""
    try:
        user = await auth_manager.create_user(user_data)
        tokens = await auth_manager.create_tokens(user.id)
        return tokens
    except Exception as e:
        logger.error("Registration failed", error=str(e))
        raise HTTPException(status_code=400, detail="Registration failed")

@app.post("/api/auth/login", response_model=TokenResponse)
@rate_limit(requests=10, window=60)  # 10 login attempts per minute
async def login(credentials: UserLogin):
    """Authenticate user and return tokens"""
    try:
        user = await auth_manager.authenticate_user(credentials.email, credentials.password)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        tokens = await auth_manager.create_tokens(user.id)
        return tokens
    except Exception as e:
        logger.error("Login failed", error=str(e))
        raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/api/auth/refresh", response_model=TokenResponse)
async def refresh_token(refresh_token: str):
    """Refresh access token"""
    try:
        tokens = await auth_manager.refresh_tokens(refresh_token)
        return tokens
    except Exception as e:
        logger.error("Token refresh failed", error=str(e))
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# Project endpoints
@app.get("/api/projects", response_model=List[ProjectResponse])
@rate_limit(requests=30, window=60)
async def get_projects(user_id: str = Depends(get_current_user)):
    """Get all projects for the authenticated user"""
    try:
        projects = await db_manager.get_user_projects(user_id)
        return projects
    except Exception as e:
        logger.error("Failed to fetch projects", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch projects")

@app.post("/api/projects", response_model=ProjectResponse)
@rate_limit(requests=10, window=60)
async def create_project(
    project_data: ProjectCreate,
    user_id: str = Depends(get_current_user)
):
    """Create a new project"""
    try:
        project = await db_manager.create_project(project_data, user_id)
        return project
    except Exception as e:
        logger.error("Failed to create project", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to create project")

@app.get("/api/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Get a specific project"""
    try:
        project = await db_manager.get_project(project_id, user_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        return project
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to fetch project", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch project")

# Preview endpoints
@app.get("/api/projects/{project_id}/previews", response_model=List[PreviewResponse])
async def get_previews(project_id: str, user_id: str = Depends(get_current_user)):
    """Get all previews for a project"""
    try:
        # Verify project ownership
        project = await db_manager.get_project(project_id, user_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        previews = await db_manager.get_project_previews(project_id)
        return previews
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to fetch previews", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch previews")

@app.post("/api/projects/{project_id}/generate")
@rate_limit(requests=5, window=60)  # 5 generations per minute
async def start_generation(
    project_id: str,
    request: GenerationRequest,
    user_id: str = Depends(get_current_user)
):
    """Start UI generation process"""
    try:
        # Verify project ownership
        project = await db_manager.get_project(project_id, user_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Initialize Cerebras client
        cerebras_client = CerebrasClient(settings.CEREBRAS_API_KEY)
        
        # Create orchestrator
        orchestrator = CrewAIOrchestrator(project_id, request.prompt, cerebras_client)
        
        # Start generation in background
        asyncio.create_task(orchestrator.orchestrate_generation())
        
        return {"message": "Generation started", "project_id": project_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to start generation", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to start generation")

# Agent endpoints
@app.get("/api/agents", response_model=List[AgentResponse])
async def get_agents():
    """Get all available agents"""
    try:
        agents = await db_manager.get_agents()
        return agents
    except Exception as e:
        logger.error("Failed to fetch agents", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch agents")

# WebSocket endpoint for real-time updates
@app.websocket("/api/ws/{project_id}")
async def websocket_endpoint(websocket: WebSocket, project_id: str):
    """WebSocket endpoint for real-time project updates"""
    await websocket_manager.connect(websocket, project_id)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get("type") == "start_generation":
                # Start generation process
                cerebras_client = CerebrasClient(settings.CEREBRAS_API_KEY)
                orchestrator = CrewAIOrchestrator(project_id, message.get("prompt"), cerebras_client)
                asyncio.create_task(orchestrator.orchestrate_generation())
            
    except WebSocketDisconnect:
        websocket_manager.disconnect(websocket, project_id)
    except Exception as e:
        logger.error("WebSocket error", error=str(e))
        websocket_manager.disconnect(websocket, project_id)

# Monitoring endpoints
@app.get("/api/metrics")
async def get_metrics(user_id: str = Depends(get_current_user)):
    """Get system metrics (admin only)"""
    if not monitoring_service:
        raise HTTPException(status_code=404, detail="Monitoring not enabled")
    
    metrics = await monitoring_service.get_metrics()
    return metrics

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )

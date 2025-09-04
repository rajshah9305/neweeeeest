"""
Pydantic schemas for the UI Design Studio API
"""

from datetime import datetime
from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field, validator
from enum import Enum

# Enums
class ProjectStatus(str, Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"

class PreviewStatus(str, Enum):
    QUEUED = "queued"
    GENERATING = "generating"
    COMPLETE = "complete"
    ERROR = "error"

class AgentStatus(str, Enum):
    IDLE = "idle"
    ACTIVE = "active"
    QUEUED = "queued"
    COMPLETE = "complete"
    ERROR = "error"

class PreviewType(str, Enum):
    HERO_FOCUSED = "hero-focused"
    FEATURE_GRID = "feature-grid"
    SOCIAL_PROOF = "social-proof"
    MINIMALIST = "minimalist"

class SenderType(str, Enum):
    USER = "user"
    SYSTEM = "system"
    AGENT = "agent"

# Base models
class BaseResponse(BaseModel):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None

# User models
class UserCreate(BaseModel):
    email: str = Field(..., regex=r'^[^@]+@[^@]+\.[^@]+$')
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2, max_length=100)

class UserLogin(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int

# Project models
class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: ProjectStatus = ProjectStatus.ACTIVE

class ProjectResponse(BaseResponse):
    name: str
    description: Optional[str]
    status: ProjectStatus
    user_id: str

# Preview models
class PreviewResponse(BaseResponse):
    project_id: str
    name: str
    type: PreviewType
    status: PreviewStatus
    generated_code: Optional[str]
    preview_html: Optional[str]
    generation_time: Optional[int]
    metadata: Optional[Dict[str, Any]] = None

class PreviewUpdate(BaseModel):
    status: Optional[PreviewStatus] = None
    generated_code: Optional[str] = None
    preview_html: Optional[str] = None
    generation_time: Optional[int] = None
    metadata: Optional[Dict[str, Any]] = None

# Agent models
class AgentResponse(BaseResponse):
    name: str
    role: str
    status: AgentStatus
    progress: int = Field(0, ge=0, le=100)
    current_task: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class AgentUpdate(BaseModel):
    status: Optional[AgentStatus] = None
    progress: Optional[int] = Field(None, ge=0, le=100)
    current_task: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

# Chat message models
class ChatMessageCreate(BaseModel):
    sender: SenderType
    sender_name: Optional[str] = None
    content: str = Field(..., min_length=1, max_length=10000)
    metadata: Optional[Dict[str, Any]] = None

class ChatMessageResponse(BaseResponse):
    project_id: str
    sender: SenderType
    sender_name: Optional[str]
    content: str
    metadata: Optional[Dict[str, Any]]

# Generation models
class GenerationRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=5000)
    preview_types: Optional[List[PreviewType]] = None
    settings: Optional[Dict[str, Any]] = None

class GenerationResponse(BaseModel):
    project_id: str
    generation_id: str
    status: str
    estimated_completion_time: Optional[int] = None

# WebSocket message models
class WebSocketMessage(BaseModel):
    type: str
    data: Dict[str, Any]

class AgentUpdateMessage(WebSocketMessage):
    type: Literal["agent_update"] = "agent_update"
    data: AgentUpdate

class PreviewUpdateMessage(WebSocketMessage):
    type: Literal["preview_update"] = "preview_update"
    data: PreviewResponse

class SystemMessage(WebSocketMessage):
    type: Literal["system_message"] = "system_message"
    data: Dict[str, str]

# Error models
class ErrorDetail(BaseModel):
    field: str
    message: str
    code: str

class ValidationError(BaseModel):
    detail: List[ErrorDetail]
    timestamp: datetime

# Analytics models
class AnalyticsData(BaseModel):
    total_projects: int
    total_previews: int
    generation_success_rate: float
    average_generation_time: float
    active_agents: int

class UsageMetrics(BaseModel):
    user_id: str
    projects_created: int
    generations_started: int
    api_calls_made: int
    tokens_consumed: int
    period_start: datetime
    period_end: datetime

# Export models
class ExportRequest(BaseModel):
    preview_ids: List[str]
    format: Literal["zip", "tar", "individual"] = "zip"
    include_assets: bool = True
    include_documentation: bool = True

class ExportResponse(BaseModel):
    export_id: str
    download_url: str
    expires_at: datetime
    file_size: int
    format: str

# Configuration models
class SystemConfig(BaseModel):
    max_projects_per_user: int = 50
    max_previews_per_project: int = 20
    max_generation_time: int = 300  # seconds
    rate_limit_per_minute: int = 60
    enable_monitoring: bool = True
    enable_analytics: bool = True

class FeatureFlags(BaseModel):
    enable_ai_generation: bool = True
    enable_real_time_collaboration: bool = True
    enable_export: bool = True
    enable_analytics: bool = True
    enable_webhooks: bool = False

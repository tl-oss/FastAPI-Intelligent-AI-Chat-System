from pydantic import BaseModel
from typing import Optional, Any, Dict
from datetime import datetime


class SystemConfigResponse(BaseModel):
    id: int
    key: str
    value: Any
    description: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class SystemConfigUpdate(BaseModel):
    value: Any
    description: Optional[str] = None


class AnnouncementCreate(BaseModel):
    title: str
    content: str
    is_active: Optional[bool] = True
    priority: Optional[int] = 0


class AnnouncementUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    is_active: Optional[bool] = None
    priority: Optional[int] = None


class AnnouncementResponse(BaseModel):
    id: int
    title: str
    content: str
    is_active: bool
    priority: int
    created_at: datetime

    class Config:
        from_attributes = True


class SystemStats(BaseModel):
    total_users: int
    active_users: int
    total_sessions: int
    total_messages: int
    total_tokens: int
    total_revenue: float
    today_new_users: int
    today_active_users: int

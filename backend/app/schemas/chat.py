from pydantic import BaseModel, Field, field_serializer, model_validator
from typing import List, Optional, Dict, Any, TYPE_CHECKING
from datetime import datetime


class ChatSessionCreate(BaseModel):
    title: Optional[str] = "新对话"
    model: Optional[str] = "gpt-3.5-turbo"
    system_prompt: Optional[str] = None
    temperature: Optional[float] = Field(0.7, ge=0, le=2)
    max_tokens: Optional[int] = Field(2000, ge=1, le=8000)


class ChatSessionUpdate(BaseModel):
    title: Optional[str] = None
    model: Optional[str] = None
    system_prompt: Optional[str] = None
    temperature: Optional[float] = Field(None, ge=0, le=2)
    max_tokens: Optional[int] = Field(None, ge=1, le=8000)


class ChatSessionResponse(BaseModel):
    id: int
    title: str
    model: str
    system_prompt: Optional[str] = None
    temperature: float
    max_tokens: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    message_count: Optional[int] = 0

    class Config:
        from_attributes = True


class MessageCreate(BaseModel):
    content: str
    role: Optional[str] = "user"
    file_ids: Optional[List[int]] = []
    metadata: Optional[Dict[str, Any]] = {}


class MessageResponse(BaseModel):
    id: int
    session_id: int
    role: str
    content: str
    file_ids: List[int] = []
    metadata: Dict[str, Any] = Field(default={})
    created_at: datetime

    class Config:
        from_attributes = True
        populate_by_name = True

    @model_validator(mode="before")
    @classmethod
    def extract_metadata(cls, data):
        if isinstance(data, dict):
            if 'message_metadata' in data:
                data['metadata'] = data.pop('message_metadata')
        else:
            if hasattr(data, 'message_metadata'):
                from sqlalchemy.orm import class_mapper
                mapper = class_mapper(data.__class__)
                data_dict = {c.key: getattr(data, c.key) for c in mapper.columns}
                if 'message_metadata' in data_dict:
                    data_dict['metadata'] = data_dict.pop('message_metadata')
                return data_dict
        return data


class ChatRequest(BaseModel):
    session_id: Optional[int] = None
    message: str
    file_ids: Optional[List[int]] = []
    stream: Optional[bool] = True


class TokenUsageResponse(BaseModel):
    id: int
    model: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    cost: float
    created_at: datetime

    class Config:
        from_attributes = True


class UserUsageStats(BaseModel):
    total_tokens: int
    total_cost: float
    session_count: int
    message_count: int
    period: str

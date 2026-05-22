from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import List

from app.core import get_db, get_current_user
from app.models import User, ChatSession, Message
from app.schemas import (
    ChatSessionCreate,
    ChatSessionUpdate,
    ChatSessionResponse,
    MessageCreate,
    MessageResponse,
    ChatRequest,
    TokenUsageResponse,
    UserUsageStats,
)
from app.services import token_billing_service, openai_service

router = APIRouter(prefix="/chat", tags=["聊天"])


@router.get("/sessions", response_model=List[ChatSessionResponse])
async def get_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id, ChatSession.is_active == True)
        .order_by(desc(ChatSession.updated_at), desc(ChatSession.created_at))
        .offset(skip)
        .limit(limit)
    )
    sessions = result.scalars().all()

    session_responses = []
    for session in sessions:
        msg_count = await db.execute(
            select(func.count(Message.id)).where(Message.session_id == session.id)
        )
        session_response = ChatSessionResponse.model_validate(session)
        session_response.message_count = msg_count.scalar() or 0
        session_responses.append(session_response)

    return session_responses


@router.post("/sessions", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_in: ChatSessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = ChatSession(
        user_id=current_user.id,
        title=session_in.title,
        model=session_in.model,
        system_prompt=session_in.system_prompt,
        temperature=session_in.temperature,
        max_tokens=session_in.max_tokens,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/sessions/{session_id}", response_model=ChatSessionResponse)
async def get_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    msg_count = await db.execute(
        select(func.count(Message.id)).where(Message.session_id == session.id)
    )
    response = ChatSessionResponse.model_validate(session)
    response.message_count = msg_count.scalar() or 0
    return response


@router.put("/sessions/{session_id}", response_model=ChatSessionResponse)
async def update_session(
    session_id: int,
    session_in: ChatSessionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    update_data = session_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(session, field, value)

    await db.commit()
    await db.refresh(session)
    return session


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.is_active = False
    await db.commit()


@router.get("/sessions/{session_id}/messages", response_model=List[MessageResponse])
async def get_messages(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    result = await db.execute(
        select(Message)
        .where(Message.session_id == session_id)
        .order_by(Message.created_at)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.post("/sessions/{session_id}/messages", response_model=MessageResponse)
async def create_message(
    session_id: int,
    message_in: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    message = Message(
        session_id=session_id,
        role=message_in.role,
        content=message_in.content,
        file_ids=message_in.file_ids,
        message_metadata=message_in.metadata,
    )
    db.add(message)
    await db.commit()
    await db.refresh(message)
    return message


@router.get("/usage/{period}", response_model=UserUsageStats)
async def get_usage_stats(
    period: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if period not in ["day", "week", "month", "year"]:
        raise HTTPException(status_code=400, detail="Invalid period. Use day, week, month, or year")

    stats = await token_billing_service.get_user_usage(db, current_user.id, period)
    return UserUsageStats(**stats)


@router.get("/usage", response_model=List[TokenUsageResponse])
async def get_usage_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
):
    from app.models import TokenUsage
    result = await db.execute(
        select(TokenUsage)
        .where(TokenUsage.user_id == current_user.id)
        .order_by(desc(TokenUsage.created_at))
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()

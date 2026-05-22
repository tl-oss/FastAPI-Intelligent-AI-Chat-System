from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.core import get_db, get_current_admin_user
from app.models import User, ChatSession, Message, TokenUsage, SystemConfig, Announcement
from app.schemas import (
    UserResponse,
    UserAdminUpdate,
    SystemConfigResponse,
    SystemConfigUpdate,
    AnnouncementCreate,
    AnnouncementUpdate,
    AnnouncementResponse,
    SystemStats,
    TokenUsageResponse,
)

router = APIRouter(prefix="/admin", tags=["管理后台"])


@router.get("/stats", response_model=SystemStats)
async def get_system_stats(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    today = datetime.utcnow().date()

    total_users = await db.execute(select(func.count(User.id)))
    active_users = await db.execute(select(func.count(User.id)).where(User.is_active == True))
    total_sessions = await db.execute(select(func.count(ChatSession.id)))
    total_messages = await db.execute(select(func.count(Message.id)))
    total_tokens = await db.execute(select(func.sum(TokenUsage.total_tokens)))
    total_revenue = await db.execute(select(func.sum(TokenUsage.cost)))

    today_new_users = await db.execute(
        select(func.count(User.id)).where(func.date(User.created_at) == today)
    )
    today_active = await db.execute(
        select(func.count(func.distinct(TokenUsage.user_id))).where(
            func.date(TokenUsage.created_at) == today
        )
    )

    return SystemStats(
        total_users=total_users.scalar() or 0,
        active_users=active_users.scalar() or 0,
        total_sessions=total_sessions.scalar() or 0,
        total_messages=total_messages.scalar() or 0,
        total_tokens=total_tokens.scalar() or 0,
        total_revenue=total_revenue.scalar() or 0,
        today_new_users=today_new_users.scalar() or 0,
        today_active_users=today_active.scalar() or 0,
    )


@router.get("/users", response_model=List[UserResponse])
async def get_users(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = None,
):
    query = select(User)
    if search:
        query = query.where(User.email.ilike(f"%{search}%") | User.username.ilike(f"%{search}%"))
    if is_active is not None:
        query = query.where(User.is_active == is_active)

    query = query.order_by(desc(User.created_at)).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user_detail(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_in: UserAdminUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    update_data = user_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(user, field, value)

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/users/{user_id}/usage", response_model=List[TokenUsageResponse])
async def get_user_usage(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(TokenUsage)
        .where(TokenUsage.user_id == user_id)
        .order_by(desc(TokenUsage.created_at))
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/configs", response_model=List[SystemConfigResponse])
async def get_system_configs(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(SystemConfig))
    return result.scalars().all()


@router.put("/configs/{key}", response_model=SystemConfigResponse)
async def update_system_config(
    key: str,
    config_in: SystemConfigUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(SystemConfig).where(SystemConfig.key == key))
    config = result.scalar_one_or_none()
    if not config:
        config = SystemConfig(key=key)
        db.add(config)

    config.value = config_in.value
    if config_in.description:
        config.description = config_in.description

    await db.commit()
    await db.refresh(config)
    return config


@router.get("/announcements", response_model=List[AnnouncementResponse])
async def get_announcements(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    is_active: Optional[bool] = None,
):
    query = select(Announcement)
    if is_active is not None:
        query = query.where(Announcement.is_active == is_active)
    query = query.order_by(desc(Announcement.priority), desc(Announcement.created_at))

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/announcements", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
async def create_announcement(
    announcement_in: AnnouncementCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    announcement = Announcement(
        title=announcement_in.title,
        content=announcement_in.content,
        is_active=announcement_in.is_active,
        priority=announcement_in.priority,
    )
    db.add(announcement)
    await db.commit()
    await db.refresh(announcement)
    return announcement


@router.put("/announcements/{announcement_id}", response_model=AnnouncementResponse)
async def update_announcement(
    announcement_id: int,
    announcement_in: AnnouncementUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Announcement).where(Announcement.id == announcement_id))
    announcement = result.scalar_one_or_none()
    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    update_data = announcement_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(announcement, field, value)

    await db.commit()
    await db.refresh(announcement)
    return announcement


@router.delete("/announcements/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_announcement(
    announcement_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Announcement).where(Announcement.id == announcement_id))
    announcement = result.scalar_one_or_none()
    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    await db.delete(announcement)
    await db.commit()


@router.get("/sessions", response_model=List[dict])
async def get_all_sessions(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(ChatSession, User)
        .join(User, ChatSession.user_id == User.id)
        .order_by(desc(ChatSession.created_at))
        .offset(skip)
        .limit(limit)
    )
    sessions = []
    for session, user in result.all():
        msg_count = await db.execute(
            select(func.count(Message.id)).where(Message.session_id == session.id)
        )
        sessions.append({
            "id": session.id,
            "title": session.title,
            "model": session.model,
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "message_count": msg_count.scalar() or 0,
            "is_active": session.is_active,
            "created_at": session.created_at,
            "updated_at": session.updated_at,
        })
    return sessions

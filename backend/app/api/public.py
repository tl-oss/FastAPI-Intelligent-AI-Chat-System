from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List

from app.core import get_db
from app.models import Announcement
from app.schemas import AnnouncementResponse

router = APIRouter(prefix="/public", tags=["公开"])


@router.get("/announcements", response_model=List[AnnouncementResponse])
async def get_active_announcements(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Announcement)
        .where(Announcement.is_active == True)
        .order_by(desc(Announcement.priority), desc(Announcement.created_at))
    )
    return result.scalars().all()


@router.get("/health")
async def health_check():
    return {"status": "healthy"}

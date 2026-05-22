from celery import Celery
from app.core.config import settings
import asyncio

celery = Celery(
    "ai_chat",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Shanghai",
    enable_utc=True,
    task_track_started=True,
)


@celery.task(bind=True, max_retries=3)
def send_email_notification(self, to_email: str, subject: str, content: str):
    try:
        print(f"Sending email to {to_email}: {subject}")
        return {"status": "success", "to": to_email, "subject": subject}
    except Exception as e:
        self.retry(exc=e, countdown=60)


@celery.task(bind=True)
def process_uploaded_file(self, file_id: int, file_path: str, mime_type: str):
    try:
        print(f"Processing file {file_id}: {file_path}")
        if mime_type and mime_type.startswith("image/"):
            try:
                from PIL import Image
                with Image.open(file_path) as img:
                    width, height = img.size
                    return {
                        "file_id": file_id,
                        "type": "image",
                        "width": width,
                        "height": height,
                    }
            except ImportError:
                pass

        return {"file_id": file_id, "status": "processed"}
    except Exception as e:
        self.retry(exc=e, countdown=30)


@celery.task
def generate_daily_report():
    from datetime import datetime
    from sqlalchemy import create_engine, select, func
    from app.models import User, TokenUsage, ChatSession, Message

    engine = create_engine(settings.DATABASE_SYNC_URL)
    from sqlalchemy.orm import sessionmaker
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()

    today = datetime.utcnow().date()

    stats = {
        "date": today.isoformat(),
        "new_users": db.execute(
            select(func.count(User.id)).where(func.date(User.created_at) == today)
        ).scalar() or 0,
        "active_users": db.execute(
            select(func.count(func.distinct(TokenUsage.user_id))).where(
                func.date(TokenUsage.created_at) == today
            )
        ).scalar() or 0,
        "total_sessions": db.execute(
            select(func.count(ChatSession.id)).where(
                func.date(ChatSession.created_at) == today
            )
        ).scalar() or 0,
        "total_messages": db.execute(
            select(func.count(Message.id)).where(
                func.date(Message.created_at) == today
            )
        ).scalar() or 0,
        "total_tokens": db.execute(
            select(func.sum(TokenUsage.total_tokens)).where(
                func.date(TokenUsage.created_at) == today
            )
        ).scalar() or 0,
        "total_revenue": db.execute(
            select(func.sum(TokenUsage.cost)).where(
                func.date(TokenUsage.created_at) == today
            )
        ).scalar() or 0,
    }

    db.close()
    print(f"Daily report generated: {stats}")
    return stats


@celery.on_after_configure.connect
def setup_periodic_tasks(sender, **kwargs):
    sender.add_periodic_task(
        60.0 * 60 * 24,
        generate_daily_report.s(),
        name="Generate daily report",
    )

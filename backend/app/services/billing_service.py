from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
from datetime import datetime, timedelta
from app.models import TokenUsage, User
from app.core.config import settings


class TokenBillingService:
    @staticmethod
    def calculate_cost(total_tokens: int, model: str) -> float:
        price_per_1k = settings.TOKEN_PRICE_PER_1K
        if "gpt-4" in model:
            price_per_1k = 0.03
        elif "gpt-3.5-turbo" in model:
            price_per_1k = 0.002
        return (total_tokens / 1000) * price_per_1k

    @staticmethod
    async def record_usage(
        db: AsyncSession,
        user_id: int,
        session_id: int,
        message_id: int,
        model: str,
        prompt_tokens: int,
        completion_tokens: int,
    ) -> TokenUsage:
        total_tokens = prompt_tokens + completion_tokens
        cost = TokenBillingService.calculate_cost(total_tokens, model)

        usage = TokenUsage(
            user_id=user_id,
            session_id=session_id,
            message_id=message_id,
            model=model,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
            cost=cost,
        )
        db.add(usage)

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user:
            user.balance -= cost
            user.total_tokens_used += total_tokens

        await db.commit()
        await db.refresh(usage)
        return usage

    @staticmethod
    async def check_balance(db: AsyncSession, user_id: int, estimated_tokens: int) -> bool:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            return False

        estimated_cost = TokenBillingService.calculate_cost(estimated_tokens, settings.OPENAI_MODEL)
        return user.balance >= estimated_cost

    @staticmethod
    async def get_user_usage(
        db: AsyncSession,
        user_id: int,
        period: str = "month",
    ) -> dict:
        now = datetime.utcnow()
        if period == "day":
            start_date = now - timedelta(days=1)
        elif period == "week":
            start_date = now - timedelta(weeks=1)
        elif period == "month":
            start_date = now - timedelta(days=30)
        else:
            start_date = now - timedelta(days=365)

        result = await db.execute(
            select(
                func.sum(TokenUsage.total_tokens).label("total_tokens"),
                func.sum(TokenUsage.cost).label("total_cost"),
                func.count(func.distinct(TokenUsage.session_id)).label("session_count"),
                func.count(TokenUsage.id).label("usage_count"),
            ).where(
                TokenUsage.user_id == user_id,
                TokenUsage.created_at >= start_date,
            )
        )
        row = result.one()

        return {
            "total_tokens": row.total_tokens or 0,
            "total_cost": row.total_cost or 0,
            "session_count": row.session_count or 0,
            "message_count": row.usage_count or 0,
            "period": period,
        }


token_billing_service = TokenBillingService()

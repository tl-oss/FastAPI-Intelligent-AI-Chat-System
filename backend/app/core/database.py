from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import create_engine
import os
from .config import settings

Base = declarative_base()


def get_database_urls():
    async_url = settings.DATABASE_URL
    sync_url = settings.DATABASE_SYNC_URL
    db_type = "PostgreSQL"

    try:
        if "postgresql" in async_url:
            import asyncio
            loop = asyncio.new_event_loop()
            try:
                test_engine = create_async_engine(async_url, pool_pre_ping=True, connect_args={"server_settings": {"client_encoding": "utf8"}})
                async def test_conn():
                    async with test_engine.connect():
                        pass
                loop.run_until_complete(test_conn())
                loop.run_until_complete(test_engine.dispose())
            finally:
                loop.close()
    except Exception as e:
        print(f"⚠️  PostgreSQL 连接失败，错误: {e}")
        print("🔄 切换到 SQLite 数据库...")
        db_path = os.path.join(os.path.dirname(__file__), "..", "..", "ai_chat.db")
        async_url = f"sqlite+aiosqlite:///{db_path}"
        sync_url = f"sqlite:///{db_path}"
        db_type = "SQLite"
        print(f"✅ 使用 SQLite 数据库: {db_path}")
    
    return async_url, sync_url, db_type


async_url, sync_url, CURRENT_DB_TYPE = get_database_urls()

if CURRENT_DB_TYPE == "PostgreSQL":
    async_engine = create_async_engine(
        async_url,
        echo=False,
        future=True,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        connect_args={"server_settings": {"client_encoding": "utf8"}},
    )
else:
    async_engine = create_async_engine(
        async_url,
        echo=False,
        future=True,
    )

AsyncSessionLocal = async_sessionmaker(
    async_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)

if CURRENT_DB_TYPE == "PostgreSQL":
    sync_engine = create_engine(
        sync_url,
        echo=False,
        future=True,
        pool_pre_ping=True,
        connect_args={"options": "-c client_encoding=utf8"},
    )
else:
    sync_engine = create_engine(
        sync_url,
        echo=False,
        future=True,
    )


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

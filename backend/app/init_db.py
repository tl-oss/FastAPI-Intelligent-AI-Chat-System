from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.core.database import Base, sync_engine, CURRENT_DB_TYPE
from app.core.security import get_password_hash
from app.models import User, SystemConfig


def init_db():
    print(f"🔌 使用数据库: {CURRENT_DB_TYPE}")
    
    Base.metadata.create_all(bind=sync_engine)

    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)
    db = SessionLocal()

    try:
        result = db.execute(select(User).where(User.email == settings.ADMIN_EMAIL))
        admin = result.scalar_one_or_none()

        if not admin:
            admin = User(
                email=settings.ADMIN_EMAIL,
                username="admin",
                password_hash=get_password_hash(settings.ADMIN_PASSWORD),
                is_admin=True,
                balance=9999.0,
                bio="系统管理员",
            )
            db.add(admin)
            print(f"✅ 创建管理员用户: {settings.ADMIN_EMAIL}")

        configs = [
            {"key": "site_name", "value": "AI 聊天平台", "description": "站点名称"},
            {"key": "max_tokens_per_request", "value": 4000, "description": "单次请求最大 Token 数"},
            {"key": "default_model", "value": "gpt-3.5-turbo", "description": "默认 AI 模型"},
            {"key": "registration_enabled", "value": True, "description": "是否允许注册"},
            {"key": "welcome_bonus", "value": 10.0, "description": "新用户赠送余额"},
        ]

        for cfg in configs:
            result = db.execute(select(SystemConfig).where(SystemConfig.key == cfg["key"]))
            if not result.scalar_one_or_none():
                db_config = SystemConfig(**cfg)
                db.add(db_config)
                print(f"✅ 创建系统配置: {cfg['key']}")

        db.commit()
        print(f"\n🎉 数据库初始化完成!")
        print(f"👤 管理员账号: {settings.ADMIN_EMAIL}")
        print(f"🔑 管理员密码: {settings.ADMIN_PASSWORD}")

    except Exception as e:
        db.rollback()
        print(f"❌ 初始化数据库时出错: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_db()

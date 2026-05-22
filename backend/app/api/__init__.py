from fastapi import APIRouter
from .auth import router as auth_router
from .chat import router as chat_router
from .files import router as files_router
from .admin import router as admin_router
from .public import router as public_router
from .websocket import router as websocket_router

api_router = APIRouter(prefix="/api")

api_router.include_router(auth_router)
api_router.include_router(chat_router)
api_router.include_router(files_router)
api_router.include_router(admin_router)
api_router.include_router(public_router)

__all__ = ["api_router", "websocket_router"]

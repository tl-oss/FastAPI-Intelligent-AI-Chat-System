from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Dict, List, Optional
import json
from datetime import datetime

from app.core import get_db
from app.core.security import oauth2_scheme
from app.core.database import AsyncSessionLocal
from app.models import User, ChatSession, Message
from app.services import openai_service, token_billing_service
from app.core.config import settings

router = APIRouter(tags=["WebSocket"])


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: int):
        if user_id in self.active_connections:
            del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_json(message)

    async def broadcast(self, message: dict):
        for connection in self.active_connections.values():
            await connection.send_json(message)


manager = ConnectionManager()


async def get_user_from_token(token: str, db: AsyncSession) -> Optional[User]:
    from jose import JWTError, jwt
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")
        if user_id is None or token_type != "access":
            return None
    except JWTError:
        return None

    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()
    return user


@router.websocket("/ws/chat")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
):
    async with AsyncSessionLocal() as db:
        user = await get_user_from_token(token, db)
        if not user:
            await websocket.accept()
            await websocket.send_json({"type": "error", "message": "Invalid token"})
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        await manager.connect(websocket, user.id)

        try:
            while True:
                data = await websocket.receive_text()
                try:
                    message_data = json.loads(data)
                except json.JSONDecodeError:
                    await manager.send_personal_message(
                        {"type": "error", "message": "Invalid JSON format"},
                        user.id,
                    )
                    continue

                action = message_data.get("action")
                session_id = message_data.get("session_id")
                content = message_data.get("content", "")
                file_ids = message_data.get("file_ids", [])

                if action == "send_message":
                    if not session_id or not content:
                        await manager.send_personal_message(
                            {"type": "error", "message": "session_id and content are required"},
                            user.id,
                        )
                        continue

                    result = await db.execute(
                        select(ChatSession).where(
                            ChatSession.id == session_id,
                            ChatSession.user_id == user.id,
                        )
                    )
                    session = result.scalar_one_or_none()
                    if not session:
                        await manager.send_personal_message(
                            {"type": "error", "message": "Session not found"},
                            user.id,
                        )
                        continue

                    has_balance = await token_billing_service.check_balance(
                        db, user.id, len(content) // 4 + 500
                    )
                    if not has_balance:
                        await manager.send_personal_message(
                            {"type": "error", "message": "Insufficient balance"},
                            user.id,
                        )
                        continue

                    user_message = Message(
                        session_id=session_id,
                        role="user",
                        content=content,
                        file_ids=file_ids,
                    )
                    db.add(user_message)
                    await db.commit()
                    await db.refresh(user_message)

                    await manager.send_personal_message(
                        {
                            "type": "message",
                            "data": {
                                "id": user_message.id,
                                "role": user_message.role,
                                "content": user_message.content,
                                "created_at": user_message.created_at.isoformat(),
                            },
                        },
                        user.id,
                    )

                    result = await db.execute(
                        select(Message)
                        .where(Message.session_id == session_id)
                        .order_by(Message.created_at)
                        .limit(20)
                    )
                    history_messages = result.scalars().all()

                    messages = []
                    if session.system_prompt:
                        messages.append({"role": "system", "content": session.system_prompt})
                    for msg in history_messages:
                        messages.append({"role": msg.role, "content": msg.content})

                    prompt_tokens = openai_service.count_messages_tokens(messages)

                    await manager.send_personal_message(
                        {"type": "typing", "data": {"status": "start"}},
                        user.id,
                    )

                    try:
                        stream = await openai_service.chat_completion(
                            messages=messages,
                            model=session.model,
                            temperature=session.temperature,
                            max_tokens=session.max_tokens,
                            stream=True,
                        )

                        full_content = ""
                        if stream:
                            async for chunk in stream:
                                full_content += chunk
                                await manager.send_personal_message(
                                    {
                                        "type": "stream",
                                        "data": {"content": chunk, "done": False},
                                    },
                                    user.id,
                                )

                        completion_tokens = openai_service.count_tokens(full_content)

                        assistant_message = Message(
                            session_id=session_id,
                            role="assistant",
                            content=full_content,
                            message_metadata={
                                "model": session.model,
                                "prompt_tokens": prompt_tokens,
                                "completion_tokens": completion_tokens,
                            },
                        )
                        db.add(assistant_message)
                        await db.commit()
                        await db.refresh(assistant_message)

                        await token_billing_service.record_usage(
                            db=db,
                            user_id=user.id,
                            session_id=session_id,
                            message_id=assistant_message.id,
                            model=session.model,
                            prompt_tokens=prompt_tokens,
                            completion_tokens=completion_tokens,
                        )

                        await manager.send_personal_message(
                            {
                                "type": "stream",
                                "data": {
                                    "content": "",
                                    "done": True,
                                    "message_id": assistant_message.id,
                                    "created_at": assistant_message.created_at.isoformat(),
                                },
                            },
                            user.id,
                        )

                        await manager.send_personal_message(
                            {"type": "typing", "data": {"status": "end"}},
                            user.id,
                        )

                    except Exception as e:
                        await manager.send_personal_message(
                            {"type": "error", "message": f"AI response error: {str(e)}"},
                            user.id,
                        )
                        await manager.send_personal_message(
                            {"type": "typing", "data": {"status": "end"}},
                            user.id,
                        )

                elif action == "ping":
                    await manager.send_personal_message(
                        {"type": "pong", "data": {"timestamp": datetime.utcnow().isoformat()}},
                        user.id,
                    )

                else:
                    await manager.send_personal_message(
                        {"type": "error", "message": f"Unknown action: {action}"},
                        user.id,
                    )

        except WebSocketDisconnect:
            manager.disconnect(user.id)
        except Exception as e:
            manager.disconnect(user.id)
            try:
                await websocket.send_json({"type": "error", "message": str(e)})
            except:
                pass

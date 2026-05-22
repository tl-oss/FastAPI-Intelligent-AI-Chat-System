import os
import aiofiles
import hashlib
from pathlib import Path
from typing import Optional, Tuple
from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import File as FileModel
from app.core.config import settings


class FileService:
    def __init__(self):
        self.upload_dir = Path(settings.UPLOAD_DIR)
        self.upload_dir.mkdir(parents=True, exist_ok=True)

    async def _calculate_hash(self, file_content: bytes) -> str:
        return hashlib.sha256(file_content).hexdigest()

    async def _get_extension(self, filename: str) -> str:
        return Path(filename).suffix.lower()

    def _is_allowed_extension(self, extension: str) -> bool:
        return extension in settings.ALLOWED_EXTENSIONS

    async def save_file(
        self,
        db: AsyncSession,
        user_id: int,
        file: UploadFile,
        description: Optional[str] = None,
    ) -> FileModel:
        extension = self._get_extension(file.filename)
        if not self._is_allowed_extension(extension):
            raise ValueError(f"File extension {extension} is not allowed")

        content = await file.read()

        if len(content) > settings.MAX_UPLOAD_SIZE:
            raise ValueError(f"File size exceeds maximum limit of {settings.MAX_UPLOAD_SIZE} bytes")

        file_hash = await self._calculate_hash(content)

        result = await db.execute(
            __import__("sqlalchemy").select(FileModel).where(FileModel.file_hash == file_hash)
        )
        existing_file = result.scalar_one_or_none()
        if existing_file:
            return existing_file

        import uuid
        unique_filename = f"{uuid.uuid4().hex}{extension}"
        file_path = self.upload_dir / unique_filename

        async with aiofiles.open(file_path, "wb") as f:
            await f.write(content)

        db_file = FileModel(
            user_id=user_id,
            filename=unique_filename,
            original_filename=file.filename,
            file_path=str(file_path),
            file_size=len(content),
            mime_type=file.content_type,
            file_hash=file_hash,
            description=description,
        )

        db.add(db_file)
        await db.commit()
        await db.refresh(db_file)

        return db_file

    async def get_file(self, db: AsyncSession, file_id: int, user_id: int) -> Optional[FileModel]:
        from sqlalchemy import select
        result = await db.execute(
            select(FileModel).where(
                FileModel.id == file_id,
                FileModel.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def delete_file(self, db: AsyncSession, file_id: int, user_id: int) -> bool:
        from sqlalchemy import select
        result = await db.execute(
            select(FileModel).where(
                FileModel.id == file_id,
                FileModel.user_id == user_id,
            )
        )
        db_file = result.scalar_one_or_none()
        if not db_file:
            return False

        file_path = Path(db_file.file_path)
        if file_path.exists():
            file_path.unlink()

        await db.delete(db_file)
        await db.commit()
        return True

    async def get_file_path(self, db: AsyncSession, file_id: int, user_id: int) -> Optional[Tuple[str, str, str]]:
        db_file = await self.get_file(db, file_id, user_id)
        if not db_file:
            return None
        return db_file.file_path, db_file.original_filename, db_file.mime_type


file_service = FileService()

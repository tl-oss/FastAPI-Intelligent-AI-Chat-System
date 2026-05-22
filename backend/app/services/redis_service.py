import redis.asyncio as redis
import json
from typing import Optional, Any
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)


class RedisService:
    def __init__(self):
        self.redis = None
        self.available = False
        self._in_memory_cache = {}

    async def connect(self):
        try:
            self.redis = await redis.from_url(settings.REDIS_URL, encoding="utf-8", decode_responses=True, socket_timeout=2, socket_connect_timeout=2)
            await self.redis.ping()
            self.available = True
            logger.info("✅ Redis 连接成功")
        except Exception as e:
            self.available = False
            self.redis = None
            logger.warning(f"⚠️  Redis 连接失败，使用内存缓存: {e}")

    async def close(self):
        if self.redis and self.available:
            await self.redis.close()

    async def get(self, key: str) -> Optional[Any]:
        if self.available and self.redis:
            try:
                value = await self.redis.get(key)
                if value:
                    try:
                        return json.loads(value)
                    except json.JSONDecodeError:
                        return value
            except Exception as e:
                logger.warning(f"Redis get 失败: {e}")
                return self._in_memory_cache.get(key)
        return self._in_memory_cache.get(key)

    async def set(self, key: str, value: Any, expire: int = 3600):
        if isinstance(value, (dict, list)):
            value_json = json.dumps(value)
        else:
            value_json = value
        
        self._in_memory_cache[key] = value
        
        if self.available and self.redis:
            try:
                await self.redis.setex(key, expire, value_json)
            except Exception as e:
                logger.warning(f"Redis set 失败: {e}")

    async def delete(self, key: str):
        if key in self._in_memory_cache:
            del self._in_memory_cache[key]
            
        if self.available and self.redis:
            try:
                await self.redis.delete(key)
            except Exception as e:
                logger.warning(f"Redis delete 失败: {e}")

    async def exists(self, key: str) -> bool:
        if key in self._in_memory_cache:
            return True
            
        if self.available and self.redis:
            try:
                return await self.redis.exists(key) > 0
            except Exception as e:
                logger.warning(f"Redis exists 失败: {e}")
        return False

    async def publish(self, channel: str, message: Any):
        if isinstance(message, (dict, list)):
            message = json.dumps(message)
            
        if self.available and self.redis:
            try:
                await self.redis.publish(channel, message)
            except Exception as e:
                logger.warning(f"Redis publish 失败: {e}")


redis_service = RedisService()

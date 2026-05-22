import openai
from typing import List, Dict, AsyncGenerator, Optional
from app.core.config import settings
import tiktoken


class OpenAIService:
    def __init__(self):
        self.client = openai.AsyncOpenAI(
            api_key=settings.OPENAI_API_KEY,
            base_url=settings.OPENAI_BASE_URL,
        )
        self.encoder = tiktoken.get_encoding("cl100k_base")

    def count_tokens(self, text: str) -> int:
        try:
            return len(self.encoder.encode(text))
        except Exception:
            return len(text) // 4

    def count_messages_tokens(self, messages: List[Dict]) -> int:
        tokens = 0
        for message in messages:
            tokens += 4
            tokens += self.count_tokens(message["content"])
            tokens += self.count_tokens(message["role"])
        tokens += 2
        return tokens

    async def chat_completion(
        self,
        messages: List[Dict],
        model: str = settings.OPENAI_MODEL,
        temperature: float = 0.7,
        max_tokens: int = 2000,
        stream: bool = False,
    ) -> Optional[AsyncGenerator[str, None]]:
        try:
            if stream:
                stream_resp = await self.client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    stream=True,
                )

                async def generate():
                    full_content = ""
                    async for chunk in stream_resp:
                        if chunk.choices[0].delta.content:
                            content = chunk.choices[0].delta.content
                            full_content += content
                            yield content

                return generate()
            else:
                response = await self.client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    stream=False,
                )
                return response.choices[0].message.content
        except Exception as e:
            raise Exception(f"OpenAI API Error: {str(e)}")


openai_service = OpenAIService()

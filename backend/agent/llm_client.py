"""DeepSeek V4 Pro API client — OpenAI-compatible interface."""
from openai import AsyncOpenAI
from config import settings


class LLMClient:
    def __init__(self):
        self.client = AsyncOpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )
        self.model = settings.deepseek_model

    async def chat(
        self,
        system_prompt: str = "",
        user_message: str = "",
        messages: list[dict] | None = None,
        tools: list[dict] | None = None,
        response_format: dict | None = None,
        reasoning_effort: str | None = None,
    ) -> str:
        """Non-streaming chat. Returns the content string of the assistant message."""
        msg_list = []
        if system_prompt and not messages:
            msg_list.append({"role": "system", "content": system_prompt})
        if user_message and not messages:
            msg_list.append({"role": "user", "content": user_message})
        if messages:
            msg_list = list(messages)  # copy to avoid mutation

        kwargs: dict = {
            "model": self.model,
            "messages": msg_list,
            "temperature": 1.0,
            "top_p": 1.0,
        }
        if tools:
            kwargs["tools"] = tools
            kwargs["tool_choice"] = "auto"
        if response_format:
            kwargs["response_format"] = response_format
        if reasoning_effort:
            kwargs["extra_body"] = {"thinking": {"type": "enabled"}}
            kwargs["reasoning_effort"] = reasoning_effort

        response = await self.client.chat.completions.create(**kwargs)
        choice = response.choices[0]
        return choice.message.content or ""

    async def chat_with_tools(
        self,
        messages: list[dict],
        tools: list[dict],
        reasoning_effort: str | None = None,
    ) -> dict:
        """Chat that may return tool_calls. Returns full message dict with content/tool_calls."""
        kwargs: dict = {
            "model": self.model,
            "messages": messages,
            "tools": tools,
            "tool_choice": "auto",
            "temperature": 1.0,
            "top_p": 1.0,
        }
        if reasoning_effort:
            kwargs["extra_body"] = {"thinking": {"type": "enabled"}}

        response = await self.client.chat.completions.create(**kwargs)
        msg = response.choices[0].message
        result: dict = {"role": "assistant", "content": msg.content or ""}
        if msg.tool_calls:
            result["tool_calls"] = [
                {
                    "id": tc.id,
                    "type": "function",
                    "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                }
                for tc in msg.tool_calls
            ]
        return result

    async def chat_stream(self, messages: list[dict]) -> "AsyncIterator[str]":
        """Streaming chat. Yields content delta strings."""
        stream = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=1.0,
            top_p=1.0,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta and delta.content:
                yield delta.content


# Module-level singleton
_llm_client: LLMClient | None = None


def get_llm_client() -> LLMClient:
    global _llm_client
    if _llm_client is None:
        _llm_client = LLMClient()
    return _llm_client

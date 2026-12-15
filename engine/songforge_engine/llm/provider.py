from typing import Callable, Protocol


class QuotaExceededError(Exception):
    """DeepSeek 余额不足（HTTP 402）。UI 捕获后提示充值。"""


class LLMOutputError(Exception):
    """重试后仍无法产出合法 JSON。"""


class LLMAPIError(Exception):
    """DeepSeek API HTTP error."""


class LLMAuthError(Exception):
    """API Key 无效（HTTP 401/403）。"""


class LLMProvider(Protocol):
    def chat_json(self, system: str, user: str, validate: Callable[[dict], dict | None]) -> dict: ...

import json
from typing import Callable

import httpx

from songforge_engine import config
from songforge_engine.config import DEEPSEEK_BASE_URL, DEEPSEEK_MODEL
from songforge_engine.llm.provider import LLMAPIError, LLMAuthError, LLMOutputError, QuotaExceededError

_RETRYABLE_STATUS_CODES = frozenset({408, 425, 429})


class DeepSeekProvider:
    def __init__(
        self,
        api_key: str | None = None,
        base_url: str = DEEPSEEK_BASE_URL,
        model: str = DEEPSEEK_MODEL,
        client: httpx.Client | None = None,
        max_retries: int = 3,
    ) -> None:
        if api_key is None:
            api_key = config.DEEPSEEK_API_KEY
        self._client = client or httpx.Client(base_url=base_url, timeout=60.0)
        self._model = model
        self._max_retries = max_retries
        self._auth = {"Authorization": f"Bearer {api_key}"}

    def chat_json(self, system: str, user: str, validate: Callable[[dict], dict | None]) -> dict:
        payload = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "response_format": {"type": "json_object"},
            "thinking": {"type": "disabled"},
            "temperature": 0.8,
        }
        last_error = "unknown"
        last_error_is_output = True
        for _ in range(self._max_retries):
            resp = self._client.post("/chat/completions", json=payload, headers=self._auth)
            if resp.status_code == 402:
                raise QuotaExceededError("DeepSeek 余额不足，请前往 platform.deepseek.com 充值")
            if resp.status_code in (401, 403):
                raise LLMAuthError("DeepSeek API Key 无效")
            if resp.status_code in _RETRYABLE_STATUS_CODES or resp.status_code >= 500:
                last_error = f"HTTP {resp.status_code}"
                last_error_is_output = False
                continue
            if resp.status_code >= 400:
                raise LLMAPIError(f"DeepSeek API HTTP {resp.status_code}")
            content = resp.json()["choices"][0]["message"]["content"]
            try:
                data = json.loads(content)
            except json.JSONDecodeError:
                last_error = "invalid json"
                last_error_is_output = True
                continue
            validated = validate(data)
            if isinstance(validated, dict):
                return validated
            last_error = "schema validation failed"
            last_error_is_output = True
        if last_error_is_output:
            raise LLMOutputError(f"LLM 输出 {self._max_retries} 次均不合格：{last_error}")
        raise LLMAPIError(f"DeepSeek API 请求 {self._max_retries} 次均失败：{last_error}")

    def balance(self) -> float:
        resp = self._client.get("/user/balance", headers=self._auth)
        if resp.status_code == 402:
            raise QuotaExceededError("DeepSeek 余额不足，请前往 platform.deepseek.com 充值")
        if resp.status_code in (401, 403):
            raise LLMAuthError("DeepSeek API Key 无效")
        resp.raise_for_status()
        infos = resp.json()["balance_infos"]
        return float(infos[0]["total_balance"])

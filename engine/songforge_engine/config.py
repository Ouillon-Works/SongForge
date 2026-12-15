import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
_DEEPSEEK_API_KEY: str | None = None

DEEPSEEK_BASE_URL: str = "https://api.deepseek.com"
DEEPSEEK_MODEL: str = "deepseek-flash"


def _load_deepseek_api_key() -> str:
    global _DEEPSEEK_API_KEY

    if _DEEPSEEK_API_KEY is None:
        load_dotenv(_PROJECT_ROOT / ".env")
        _DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "")
    return _DEEPSEEK_API_KEY


def __getattr__(name: str) -> Any:
    if name == "DEEPSEEK_API_KEY":
        return _load_deepseek_api_key()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

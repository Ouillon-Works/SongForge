import re

from songforge_engine.llm import LLMProvider, QuotaExceededError, LLMAuthError, LLMAPIError
from songforge_engine.song_model import LyricsDraft

_PUNCT = re.compile(r"""[，。！？、；：“”‘’《》,.!?;:"'\s]""")

LYRICS_SYSTEM = (
    "你是民谣/流行风格中文歌词作者。根据灵感文字和主题写歌词，只输出 JSON："
    '{"title": "歌名(<=8字)", "sections": [{"type": "verse|chorus|bridge", "lines": ["每句<=14字", ...]}]}。'
    "结构：两段 verse + 一段 chorus，每段 2-4 句。语言口语化、有画面感。"
)

FALLBACK_TEMPLATE = {
    "verse": ["还记得{theme}的模样", "时间把它轻轻收藏"],
    "chorus": ["{theme}啊{theme}", "唱给远方的自己听"],
}


def split_syllables(text: str) -> list[str]:
    return list(_PUNCT.sub("", text))


def fallback_lyrics(theme: str) -> LyricsDraft:
    sections = [
        {
            "type": "verse",
            "lines": [line.format(theme=theme) for line in FALLBACK_TEMPLATE["verse"]],
        },
        {
            "type": "chorus",
            "lines": [line.format(theme=theme) for line in FALLBACK_TEMPLATE["chorus"]],
        },
    ]
    return LyricsDraft.model_validate({"title": theme or "无题", "sections": sections})


def _validate(data: dict) -> dict | None:
    try:
        LyricsDraft.model_validate(data)
        return data
    except Exception:
        return None


def write_lyrics(provider: LLMProvider, analysis: dict, inspiration_text: str, *, strict: bool = False) -> LyricsDraft:
    theme = analysis.get("theme", "")
    user = f"灵感文字：\n{inspiration_text}\n\n主题：{theme}；意象：{analysis.get('imagery', [])}"
    try:
        data = provider.chat_json(LYRICS_SYSTEM, user, _validate)
    except (QuotaExceededError, LLMAuthError, LLMAPIError):
        raise
    except Exception:
        if strict:
            raise
        return fallback_lyrics(theme)
    return LyricsDraft.model_validate(data)

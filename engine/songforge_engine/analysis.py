from songforge_engine.llm import LLMProvider, QuotaExceededError, LLMAuthError, LLMAPIError
from songforge_engine.song_model import Analysis

ANALYZE_SYSTEM = (
    "你是中文歌曲灵感分析器。阅读用户的灵感文字，只输出一个 JSON 对象，字段："
    '{"mood": "positive|sad|nostalgic|energetic 之一", '
    '"theme": "一句话主题(<=10字)", '
    '"imagery": ["意象词", ...], '
    '"suggested_key": "调性如 C G Am Em", '
    '"suggested_bpm": 60-120 的整数, '
    '"suggested_style": "folk|pop"}'
)

_MOOD_KEYWORDS = {
    "sad": ["孤独", "雨", "想念", "泪", "离别", "失去", "痛", "难过", "分手"],
    "energetic": ["奔跑", "热血", "燃烧", "冲", "青春", "梦想", "奋斗"],
    "positive": ["晴天", "微笑", "幸福", "喜欢你", "阳光", "快乐", "相遇"],
}


def fallback_analysis(text: str) -> dict:
    mood = "nostalgic"
    for candidate, words in _MOOD_KEYWORDS.items():
        if any(w in text for w in words):
            mood = candidate
            break
    bpm = {"positive": 108, "energetic": 120, "sad": 70, "nostalgic": 85}[mood]
    return {
        "mood": mood,
        "theme": text[:10] or "无题",
        "imagery": [],
        "suggested_key": "C",
        "suggested_bpm": bpm,
        "suggested_style": "folk",
    }


def _validate(data: dict) -> dict | None:
    try:
        Analysis.model_validate(data)
        return data
    except Exception:
        return None


def analyze_inspiration(provider: LLMProvider, text: str, *, strict: bool = False) -> dict:
    try:
        return provider.chat_json(ANALYZE_SYSTEM, f"灵感文字：\n{text}", _validate)
    except (QuotaExceededError, LLMAuthError, LLMAPIError):
        raise
    except Exception:
        if strict:
            raise
        return fallback_analysis(text)

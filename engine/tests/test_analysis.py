import pytest

from songforge_engine.analysis import analyze_inspiration, fallback_analysis
from songforge_engine.llm import QuotaExceededError


class FakeProvider:
    def __init__(self, response: dict):
        self.response = response
        self.calls = []

    def chat_json(self, system, user, validate):
        self.calls.append(user)
        return validate(self.response)


class QuotaProvider:
    def chat_json(self, system, user, validate):
        raise QuotaExceededError("quota exhausted")


class RuntimeErrorProvider:
    def chat_json(self, system, user, validate):
        raise RuntimeError("provider unavailable")


ANALYSIS = {
    "mood": "nostalgic", "theme": "夏夜", "imagery": ["蝉鸣", "晚风"],
    "suggested_key": "C", "suggested_bpm": 85, "suggested_style": "folk",
}


def test_analyze_passes_llm_output():
    provider = FakeProvider(ANALYSIS)
    result = analyze_inspiration(provider, "夏天夜晚的操场")
    assert result["mood"] == "nostalgic"
    assert "夏天夜晚的操场" in provider.calls[0]


def test_analyze_propagates_quota_exceeded():
    with pytest.raises(QuotaExceededError):
        analyze_inspiration(QuotaProvider(), "孤独的雨夜")


def test_analyze_falls_back_when_provider_raises_other_errors():
    result = analyze_inspiration(RuntimeErrorProvider(), "孤独的雨夜")
    assert result["mood"] == "sad"


def test_fallback_sad_keywords():
    result = fallback_analysis("孤独的雨夜，想念一个人")
    assert result["mood"] == "sad"


def test_fallback_default_is_nostalgic_folk():
    result = fallback_analysis("随便写写")
    assert result["mood"] == "nostalgic"
    assert result["suggested_style"] == "folk"
    assert 60 <= result["suggested_bpm"] <= 120

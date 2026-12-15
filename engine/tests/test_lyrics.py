import pytest

from songforge_engine.llm import QuotaExceededError
from songforge_engine.lyrics import LYRICS_SYSTEM, fallback_lyrics, split_syllables, write_lyrics


class FakeProvider:
    def __init__(self, response: dict):
        self.response = response
        self.calls = []

    def chat_json(self, system, user, validate):
        self.calls.append((system, user))
        return validate(self.response)


class QuotaProvider:
    def chat_json(self, system, user, validate):
        raise QuotaExceededError("quota exhausted")


class RuntimeErrorProvider:
    def chat_json(self, system, user, validate):
        raise RuntimeError("provider unavailable")


LYRICS = {
    "title": "夏夜",
    "sections": [
        {"type": "verse", "lines": ["晚风吹过操场", "蝉鸣落进黄昏"]},
        {"type": "chorus", "lines": ["那年夏天的我们", "把梦写进了星光"]},
    ],
}


def test_split_syllables_strips_punctuation():
    assert split_syllables("你好，世界！") == ["你", "好", "世", "界"]


def test_split_syllables_strips_ascii_quotes():
    assert split_syllables(chr(34) + "你好" + chr(34)) == ["你", "好"]
    assert split_syllables(chr(39) + "你好" + chr(39)) == ["你", "好"]


def test_lyrics_system_contract():
    assert "分析" not in LYRICS_SYSTEM
    assert "verse" in LYRICS_SYSTEM
    assert "chorus" in LYRICS_SYSTEM
    assert "title" in LYRICS_SYSTEM


def test_write_lyrics_validates_llm():
    provider = FakeProvider(LYRICS)
    draft = write_lyrics(provider, {"theme": "夏夜"}, "灵感")
    assert draft.title == "夏夜"
    assert draft.sections[1].type == "chorus"
    assert provider.calls[0][0]
    assert "灵感" in provider.calls[0][1]


def test_write_lyrics_propagates_quota_exceeded():
    with pytest.raises(QuotaExceededError):
        write_lyrics(QuotaProvider(), {"theme": "夏夜"}, "灵感")


def test_write_lyrics_falls_back_when_provider_raises_other_errors():
    draft = write_lyrics(RuntimeErrorProvider(), {"theme": "夏夜"}, "灵感")
    assert any("夏夜" in line for section in draft.sections for line in section.lines)


def test_fallback_lyrics_uses_theme():
    draft = fallback_lyrics("夏夜")
    assert any("夏夜" in line for section in draft.sections for line in section.lines)
    assert draft.title == "夏夜"

import pytest
from pydantic import ValidationError

from songforge_engine.song_model import Analysis, Line, Music, Section, Song


def make_song() -> Song:
    return Song(
        id="abc123",
        title="测试歌",
        inspiration_text="一个夏天的傍晚",
        analysis=Analysis(
            mood="nostalgic", theme="夏夜回忆", imagery=["晚风", "蝉鸣"],
            suggested_key="C", suggested_bpm=88, suggested_style="folk",
        ),
        music=Music(key="C", mode="major", bpm=88, style="folk"),
        sections=[Section(type="verse", lines=[Line(text="晚风吹过", chord="C")])],
        strumming="folk",
        alphatex=None,
        created_at="2026-12-11T00:00:00",
    )


def test_song_parses():
    song = make_song()
    assert song.sections[0].lines[0].chord == "C"


def test_bpm_out_of_range_rejected():
    data = make_song().model_dump()
    data["music"]["bpm"] = 300
    with pytest.raises(ValidationError):
        Song.model_validate(data)


def test_bad_mood_rejected():
    with pytest.raises(ValidationError):
        Analysis(
            mood="angry", theme="t", imagery=[], suggested_key="C",
            suggested_bpm=90, suggested_style="folk",
        )

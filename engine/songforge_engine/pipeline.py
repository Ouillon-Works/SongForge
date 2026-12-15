from datetime import datetime
from uuid import uuid4

from songforge_engine.alphatex import song_to_alphatex
from songforge_engine.analysis import analyze_inspiration
from songforge_engine.chords import assign_chords, pick_progression, pick_strumming
from songforge_engine.llm import LLMProvider
from songforge_engine.lyrics import split_syllables, write_lyrics
from songforge_engine.song_model import Analysis, Line, Music, Section, Song

_MINOR_KEYS = {"Am", "Em", "Dm", "Bm", "F#m"}


def generate_song(provider: LLMProvider, text: str, *, strict: bool = False) -> Song:
    analysis = analyze_inspiration(provider, text, strict=strict)
    draft = write_lyrics(provider, analysis, text, strict=strict)
    music = Music(
        key=analysis["suggested_key"],
        mode="minor" if analysis["suggested_key"] in _MINOR_KEYS else "major",
        bpm=analysis["suggested_bpm"],
        style=analysis["suggested_style"],
    )
    progression = pick_progression(analysis)
    sections: list[Section] = []
    for draft_section in draft.sections:
        lines = [
            Line(
                text=text_line,
                chord="",
                syllables=split_syllables(text_line),
            )
            for text_line in draft_section.lines
        ]
        sections.append(Section(type=draft_section.type, lines=lines))
    assign_chords(sections, progression)

    song = Song(
        id=uuid4().hex,
        title=draft.title,
        inspiration_text=text,
        analysis=Analysis(**analysis),
        music=music,
        sections=sections,
        strumming=pick_strumming(music.bpm),
        alphatex=None,
        created_at=datetime.now().isoformat(timespec="seconds"),
    )
    song.alphatex = song_to_alphatex(song)
    return song

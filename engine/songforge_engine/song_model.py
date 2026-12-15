from typing import Literal, Optional

from pydantic import BaseModel, Field


class Note(BaseModel):
    pitch: int
    duration: float


class Line(BaseModel):
    text: str
    chord: str
    syllables: list[str] = Field(default_factory=list)


class Section(BaseModel):
    type: Literal["intro", "verse", "chorus", "bridge", "outro"]
    lines: list[Line]


class Analysis(BaseModel):
    mood: Literal["positive", "sad", "nostalgic", "energetic"]
    theme: str
    imagery: list[str]
    suggested_key: str
    suggested_bpm: int = Field(ge=60, le=120)
    suggested_style: Literal["folk", "pop"]


class Music(BaseModel):
    key: str
    mode: Literal["major", "minor"]
    bpm: int = Field(ge=60, le=160)
    style: Literal["folk", "pop"]


class LyricsSection(BaseModel):
    type: Literal["verse", "chorus", "bridge"]
    lines: list[str]


class LyricsDraft(BaseModel):
    title: str
    sections: list[LyricsSection]


class Song(BaseModel):
    id: str
    title: str
    inspiration_text: str
    analysis: Optional[Analysis] = None
    music: Music
    sections: list[Section]
    strumming: str
    alphatex: Optional[str] = None
    created_at: str

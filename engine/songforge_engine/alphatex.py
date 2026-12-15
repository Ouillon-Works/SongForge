import json

from songforge_engine.chords import CHORD_NOTES, STRUM_PATTERNS
from songforge_engine.song_model import Song

# alphaTex syntax verified against the official alphaTab documentation on 2026-12-11:
# https://www.alphatab.net/docs/alphatex/syntax
# https://www.alphatab.net/docs/alphatex/document-structure
# * Pitched notes are tone-accidental-octave with no whitespace. The docs use
#   uppercase ``C4`` as the canonical spelling; alphaTab 1.9 also accepts the
#   lowercase ``c4`` spelling used by CHORD_NOTES.
# * Simultaneous notes are grouped in parentheses, e.g. ``(c4 e4 g4)``.
# * ``r`` is a rest and ``:8`` changes following beats to eighth notes.
# * ``|`` terminates a bar. Newlines are whitespace, not bar delimiters, so every
#   generated bar line must end with ``|``.
# * The current docs recommend setting playback instruments as a track property.
#   The General MIDI program name is ``acousticguitarsteel``; ``acousticguitar``
#   is not a named program and falls back to program 0 (piano) in alphaTab 1.9.
# Lyrics and chord labels remain a frontend concern and are not emitted here.


def _alpha_tex_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def _bar_tokens(chord: str, pattern: list[str]) -> str:
    notes = " ".join(CHORD_NOTES[chord])
    hit = f"({notes})"
    tokens = [hit if slot != "-" else "r" for slot in pattern]
    return ":8 " + " ".join(tokens) + " |"


def song_to_alphatex(song: Song) -> str:
    pattern = STRUM_PATTERNS[song.strumming]
    lines = [
        f'\\title {_alpha_tex_string(song.title)}',
        f"\\tempo {song.music.bpm}",
        ".",
        '\\track "Guitar" { instrument acousticguitarsteel }',
    ]
    for section in song.sections:
        for line in section.lines:
            lines.append(_bar_tokens(line.chord, pattern))
    return "\n".join(lines) + "\n"

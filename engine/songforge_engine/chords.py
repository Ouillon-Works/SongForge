from songforge_engine.song_model import Section

CHORD_NOTES: dict[str, list[str]] = {
    "C": ["c4", "e4", "g4"],
    "G": ["g3", "b3", "d4"],
    "Am": ["a3", "c4", "e4"],
    "Em": ["e3", "g3", "b3"],
    "F": ["f3", "a3", "c4"],
    "Dm": ["d4", "f4", "a4"],
    "D": ["d4", "f#4", "a4"],
    "A": ["a3", "c#4", "e4"],
    "E": ["e3", "g#3", "b3"],
    "Bm": ["b3", "d4", "f#4"],
    "Cmaj7": ["c4", "e4", "g4", "b4"],
}

# (风格, 情绪) → 四和弦循环
PROGRESSIONS: dict[tuple[str, str], list[str]] = {
    ("folk", "positive"): ["C", "G", "Am", "F"],
    ("folk", "sad"): ["Am", "F", "C", "G"],
    ("folk", "nostalgic"): ["C", "Am", "F", "G"],
    ("folk", "energetic"): ["G", "Em", "C", "D"],
    ("pop", "positive"): ["G", "D", "Em", "C"],
    ("pop", "sad"): ["Em", "C", "G", "D"],
    ("pop", "nostalgic"): ["C", "G", "Am", "Em"],
    ("pop", "energetic"): ["C", "G", "Am", "F"],
}

_DEFAULT_PROGRESSION = ["C", "Am", "F", "G"]

# 8 个八分音符槽：D=下扫 U=上扫 -=空拍
STRUM_PATTERNS: dict[str, list[str]] = {
    "ballad": ["D", "-", "-", "U", "-", "-", "U", "-"],
    "folk": ["D", "-", "D", "U", "-", "U", "D", "U"],
}


def pick_progression(analysis: dict) -> list[str]:
    style = analysis.get("suggested_style", "folk")
    mood = analysis.get("mood", "nostalgic")
    return PROGRESSIONS.get((style, mood), _DEFAULT_PROGRESSION)


def pick_strumming(bpm: int) -> str:
    return "ballad" if bpm <= 84 else "folk"


def assign_chords(sections: list[Section], progression: list[str]) -> list[Section]:
    index = 0
    for section in sections:
        for line in section.lines:
            line.chord = progression[index % len(progression)]
            index += 1
    return sections

from songforge_engine.chords import (
    CHORD_NOTES, assign_chords, pick_progression, pick_strumming,
)
from songforge_engine.song_model import Line, Section


def test_chord_notes_valid():
    for name, notes in CHORD_NOTES.items():
        assert 3 <= len(notes) <= 4, name


def test_pick_progression_known_and_unknown():
    assert pick_progression({"mood": "sad", "suggested_style": "folk"}) == ["Am", "F", "C", "G"]
    assert pick_progression({"mood": "unknown-x", "suggested_style": "jazz"}) == ["C", "Am", "F", "G"]


def test_pick_strumming_boundary():
    assert pick_strumming(84) == "ballad"
    assert pick_strumming(85) == "folk"


def test_assign_chords_cycles_progression():
    sections = [Section(type="verse", lines=[Line(text="a", chord=""), Line(text="b", chord="")]),
                Section(type="chorus", lines=[Line(text="c", chord="")])]
    out = assign_chords(sections, ["C", "G", "Am", "F"])
    assert [l.chord for l in out[0].lines] == ["C", "G"]
    assert out[1].lines[0].chord == "Am"

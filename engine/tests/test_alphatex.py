from songforge_engine.song_model import Line, Music, Section, Song

from songforge_engine.alphatex import song_to_alphatex


def make_song(strumming: str = "folk", bpm: int = 88) -> Song:
    return Song(
        id="t",
        title="测试",
        inspiration_text="x",
        analysis=None,
        music=Music(key="C", mode="major", bpm=bpm, style="folk"),
        sections=[
            Section(
                type="verse",
                lines=[Line(text="一", chord="C"), Line(text="二", chord="G")],
            )
        ],
        strumming=strumming,
        alphatex=None,
        created_at="2026-12-11T00:00:00",
    )


def bars(tex: str) -> list[str]:
    return [
        line
        for line in tex.splitlines()
        if line and not line.startswith("\\") and line != "."
    ]


def test_header_contains_title_tempo_and_guitar_track():
    tex = song_to_alphatex(make_song())

    assert tex.splitlines()[:4] == [
        '\\title "测试"',
        "\\tempo 88",
        ".",
        '\\track "Guitar" { instrument acousticguitarsteel }',
    ]


def test_folk_bars_are_golden():
    # folk 模式 D-DU-UDU → 8 槽 [D,-,D,U,-,U,D,U]：6 次扫弦 2 个 rest。
    tex = song_to_alphatex(make_song())
    output_bars = bars(tex)

    assert output_bars == [
        ":8 (c4 e4 g4) r (c4 e4 g4) (c4 e4 g4) r "
        "(c4 e4 g4) (c4 e4 g4) (c4 e4 g4) |",
        ":8 (g3 b3 d4) r (g3 b3 d4) (g3 b3 d4) r "
        "(g3 b3 d4) (g3 b3 d4) (g3 b3 d4) |",
    ]


def test_ballad_bars_are_golden():
    tex = song_to_alphatex(make_song(strumming="ballad"))
    output_bars = bars(tex)

    assert output_bars == [
        ":8 (c4 e4 g4) r r (c4 e4 g4) r r (c4 e4 g4) r |",
        ":8 (g3 b3 d4) r r (g3 b3 d4) r r (g3 b3 d4) r |",
    ]


def test_lyrics_are_not_embedded_in_alphatex():
    tex = song_to_alphatex(make_song())

    assert "一" not in tex
    assert "二" not in tex


def test_title_escapes_alpha_tex_string_characters():
    song = make_song()
    song.title = 'Say "hi"\\now'

    tex = song_to_alphatex(song)

    assert '\\title "Say \\"hi\\"\\\\now"' in tex


def test_output_ends_with_trailing_newline():
    tex = song_to_alphatex(make_song())

    assert tex.endswith("\n")

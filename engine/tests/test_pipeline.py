from songforge_engine.pipeline import generate_song


class FakeProvider:
    def __init__(self, responses):
        self.responses = list(responses)

    def chat_json(self, system, user, validate):
        return validate(self.responses.pop(0))


ANALYSIS = {
    "mood": "nostalgic", "theme": "夏夜", "imagery": ["蝉鸣"],
    "suggested_key": "C", "suggested_bpm": 85, "suggested_style": "folk",
}
LYRICS = {
    "title": "夏夜",
    "sections": [
        {"type": "verse", "lines": ["晚风吹过操场", "蝉鸣落进黄昏"]},
        {"type": "chorus", "lines": ["那年夏天的我们"]},
    ],
}


def test_generate_song_full_pipeline():
    song = generate_song(FakeProvider([ANALYSIS, LYRICS]), "夏天的操场")
    # ("folk","nostalgic") → [C, Am, F, G]，按行循环
    assert [l.chord for l in song.sections[0].lines] == ["C", "Am"]
    assert song.sections[1].lines[0].chord == "F"
    assert song.music.bpm == 85
    assert song.strumming == "folk"
    assert song.sections[0].lines[0].syllables == ["晚", "风", "吹", "过", "操", "场"]
    assert song.alphatex is not None and "(c4 e4 g4)" in song.alphatex

import os
from pathlib import Path

from songforge_engine.song_model import Song


def songs_dir() -> Path:
    root = Path(os.environ.get("SONGFORGE_SONGS_DIR", str(Path(__file__).resolve().parents[2] / "songs")))
    root.mkdir(parents=True, exist_ok=True)
    return root


def save_song(song: Song) -> Path:
    path = songs_dir() / f"{song.id}.json"
    path.write_text(song.model_dump_json(), encoding="utf-8")
    return path


def load_song(song_id: str) -> Song | None:
    path = songs_dir() / f"{song_id}.json"
    if not path.exists():
        return None
    return Song.model_validate_json(path.read_text(encoding="utf-8"))


def list_songs() -> list[Song]:
    songs = [Song.model_validate_json(p.read_text(encoding="utf-8")) for p in songs_dir().glob("*.json")]
    return sorted(songs, key=lambda s: s.created_at, reverse=True)

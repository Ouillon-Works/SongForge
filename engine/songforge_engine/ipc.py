"""Single JSON request over stdin. The desktop client never opens a listening port."""
import json
import sys
from pathlib import Path
from typing import BinaryIO

from songforge_engine.llm import DeepSeekProvider, LLMAuthError, QuotaExceededError
from songforge_engine.pipeline import generate_song
from songforge_engine.song_model import Song


def engine_request(path: str, key: str, text: str, root: Path) -> dict:
    if path == '/songs':
        songs = [Song.model_validate_json(p.read_bytes()).model_dump(mode='json') for p in root.glob('*.json')]
        return {'status': 200, 'data': sorted(songs, key=lambda s: s['created_at'], reverse=True)}
    if path not in ('/quota', '/songs/generate'):
        return {'status': 404, 'data': {'detail': 'Not Found'}}
    if path == '/songs/generate' and not 2 <= len(text.strip()) <= 2000:
        return {'status': 422, 'data': {'detail': [{'loc': ['body', 'text']}]}}
    if not key.strip():
        return {'status': 401, 'data': {'detail': {'error': 'auth'}}}
    try:
        provider = DeepSeekProvider(key.strip())
        if path == '/quota':
            return {'status': 200, 'data': {'balance': provider.balance()}}
        song = generate_song(provider, text, strict=True)
        root.mkdir(parents=True, exist_ok=True)
        (root / f'{song.id}.json').write_text(song.model_dump_json(), encoding='utf-8')
        return {'status': 201, 'data': song.model_dump(mode='json')}
    except LLMAuthError:
        return {'status': 401, 'data': {'detail': {'error': 'auth'}}}
    except QuotaExceededError:
        return {'status': 402, 'data': {'detail': {'error': 'quota'}}}
    except Exception:
        return {'status': 502, 'data': {'detail': 'Generation failed'}}


def serve(reader: BinaryIO, writer: BinaryIO, root: Path) -> None:
    try:
        payload = json.loads(reader.read())
        reply = engine_request(payload['path'], payload['key'], payload['text'], root)
    except Exception:
        reply = {'status': 400, 'data': {'detail': 'Invalid request'}}
    writer.write(json.dumps(reply, ensure_ascii=False).encode('utf-8'))


if __name__ == '__main__':
    serve(sys.stdin.buffer, sys.stdout.buffer, Path(sys.argv[1]))

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from songforge_engine.llm import DeepSeekProvider, LLMAuthError, LLMProvider, QuotaExceededError
from songforge_engine.pipeline import generate_song
from songforge_engine.song_model import Song
from songforge_engine.store import list_songs, load_song, save_song

app = FastAPI(title="SongForge Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "tauri://localhost",
        "http://tauri.localhost",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


_QUOTA_DETAIL = {
    "error": "quota",
    "message": "DeepSeek 余额不足，请前往 platform.deepseek.com 充值",
}


class GenerateRequest(BaseModel):
    text: str = Field(min_length=2, max_length=2000)


def get_provider() -> LLMProvider:
    provider = getattr(app.state, "provider", None)
    if provider is None:
        provider = DeepSeekProvider()
        app.state.provider = provider
    return provider


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/songs/generate", status_code=201)
def create_song(req: GenerateRequest, provider: LLMProvider = Depends(get_provider)) -> Song:
    try:
        song = generate_song(provider, req.text)
    except QuotaExceededError:
        raise HTTPException(
            status_code=402,
            detail=_QUOTA_DETAIL,
        )
    save_song(song)
    return song


@app.get("/api/songs")
def get_songs() -> list[Song]:
    return list_songs()


@app.get("/api/songs/{song_id}")
def get_song(song_id: str) -> Song:
    song = load_song(song_id)
    if song is None:
        raise HTTPException(status_code=404, detail="song not found")
    return song


@app.get("/api/quota")
def quota(provider: LLMProvider = Depends(get_provider)) -> dict:
    try:
        return {"balance": provider.balance()}
    except QuotaExceededError:
        raise HTTPException(status_code=402, detail=_QUOTA_DETAIL)
    except LLMAuthError as exc:
        raise HTTPException(status_code=401, detail={"error": "auth", "message": str(exc)})

import pytest
from fastapi.testclient import TestClient

from songforge_engine import server
from songforge_engine.llm import LLMAuthError, QuotaExceededError


class FakeProvider:
    def chat_json(self, system, user, validate):
        return validate({
            "mood": "nostalgic", "theme": "夏夜", "imagery": [],
            "suggested_key": "C", "suggested_bpm": 85, "suggested_style": "folk",
        }) if "分析" in system else validate({
            "title": "夏夜",
            "sections": [{"type": "verse", "lines": ["晚风吹过操场", "蝉鸣落进黄昏"]}],
        })


class QuotaProvider:
    def chat_json(self, system, user, validate):
        raise QuotaExceededError("余额不足")


class BalanceProvider:
    def balance(self) -> float:
        return 12.5

    def chat_json(self, system, user, validate):
        raise RuntimeError("not used by quota endpoint")


class AuthErrorProvider:
    def balance(self) -> float:
        raise LLMAuthError("DeepSeek API Key 无效")

    def chat_json(self, system, user, validate):
        raise RuntimeError("not used by quota endpoint")


class QuotaBalanceProvider:
    def balance(self) -> float:
        raise QuotaExceededError("余额不足")

    def chat_json(self, system, user, validate):
        raise RuntimeError("not used by quota endpoint")


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("SONGFORGE_SONGS_DIR", str(tmp_path))
    original_provider = getattr(server.app.state, "provider", None)
    server.app.state.provider = FakeProvider()
    try:
        yield TestClient(server.app)
    finally:
        if original_provider is None:
            if hasattr(server.app.state, "provider"):
                delattr(server.app.state, "provider")
        else:
            server.app.state.provider = original_provider


def test_generate_creates_song(client):
    resp = client.post("/api/songs/generate", json={"text": "夏天的操场"})
    assert resp.status_code == 201
    song = resp.json()
    assert song["title"] == "夏夜"
    assert song["alphatex"]


def test_list_and_get(client):
    created = client.post("/api/songs/generate", json={"text": "夏天的操场"}).json()
    songs = client.get("/api/songs").json()
    assert [s["id"] for s in songs] == [created["id"]]
    got = client.get(f"/api/songs/{created['id']}")
    assert got.status_code == 200
    assert client.get("/api/songs/missing").status_code == 404


def test_generate_quota_error_maps_to_402(tmp_path, monkeypatch):
    monkeypatch.setenv("SONGFORGE_SONGS_DIR", str(tmp_path))
    original_provider = getattr(server.app.state, "provider", None)
    server.app.state.provider = QuotaProvider()
    try:
        client = TestClient(server.app)
        resp = client.post("/api/songs/generate", json={"text": "夏天的操场"})
    finally:
        if original_provider is None:
            if hasattr(server.app.state, "provider"):
                delattr(server.app.state, "provider")
        else:
            server.app.state.provider = original_provider
    assert resp.status_code == 402
    assert resp.json()["detail"]["error"] == "quota"


def test_quota_returns_balance(client):
    server.app.state.provider = BalanceProvider()
    resp = client.get("/api/quota")
    assert resp.status_code == 200
    assert resp.json() == {"balance": 12.5}


def test_quota_auth_error_maps_to_401(client):
    server.app.state.provider = AuthErrorProvider()
    resp = client.get("/api/quota")
    assert resp.status_code == 401
    assert resp.json()["detail"]["error"] == "auth"


def test_quota_endpoint_quota_error_maps_to_402(client):
    server.app.state.provider = QuotaBalanceProvider()
    resp = client.get("/api/quota")
    assert resp.status_code == 402
    assert resp.json()["detail"]["error"] == "quota"


def test_cors_allows_local_vite_origin(client):
    resp = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert resp.status_code == 200
    assert resp.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_get_provider_caches_deepseek_instance(monkeypatch):
    created = []

    class FakeDeepSeekProvider:
        def __init__(self):
            created.append(self)

    monkeypatch.setattr(server, "DeepSeekProvider", FakeDeepSeekProvider)
    original_provider = getattr(server.app.state, "provider", None)
    server.app.state.provider = None
    try:
        first = server.get_provider()
        second = server.get_provider()
    finally:
        if original_provider is None:
            if hasattr(server.app.state, "provider"):
                delattr(server.app.state, "provider")
        else:
            server.app.state.provider = original_provider
    assert first is second
    assert len(created) == 1

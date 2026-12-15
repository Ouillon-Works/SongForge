import io
import json

import httpx
import pytest

from songforge_engine import ipc
from songforge_engine.llm import DeepSeekProvider
from test_api import FakeProvider


def test_generate_then_list_uses_only_explicit_storage(tmp_path, monkeypatch):
    def provider(key):
        assert key == "test-key"
        return FakeProvider()

    monkeypatch.setenv("SONGFORGE_SONGS_DIR", str(tmp_path / "not-desktop"))
    monkeypatch.setattr(ipc, "DeepSeekProvider", provider)
    root = tmp_path / "新 歌曲"
    created = ipc.engine_request("/songs/generate", "test-key", "合成测试", root)
    assert created["status"] == 201
    assert created["data"]["inspiration_text"] == "合成测试"
    assert ipc.engine_request("/songs", "", "", root) == {
        "status": 200, "data": [created["data"]],
    }
    assert not (tmp_path / "not-desktop").exists()


@pytest.mark.parametrize("path", ["/songs/generate", "/quota"])
def test_missing_key_never_builds_provider(path, tmp_path, monkeypatch):
    monkeypatch.setattr(ipc, "DeepSeekProvider", lambda _: pytest.fail("unexpected provider"))
    result = ipc.engine_request(path, "  ", "合成测试", tmp_path)
    assert result["status"] == 401
    assert result["data"]["detail"]["error"] == "auth"


@pytest.mark.parametrize("path", ["/songs/generate", "/quota"])
@pytest.mark.parametrize(("status", "error"), [(401, "auth"), (402, "quota")])
def test_deepseek_http_errors_match_rest(path, status, error, tmp_path, monkeypatch):
    def handler(request):
        assert request.headers["Authorization"] == "Bearer dummy-value"
        return httpx.Response(status, text="dummy-value")

    with httpx.Client(base_url="https://example.invalid", transport=httpx.MockTransport(handler)) as client:
        monkeypatch.setattr(ipc, "DeepSeekProvider", lambda key: DeepSeekProvider(key, client=client))
        result = ipc.engine_request(path, "dummy-value", "合成测试", tmp_path)
    assert result["status"] == status
    assert result["data"]["detail"]["error"] == error
    assert "dummy-value" not in str(result)


def test_quota_success(tmp_path, monkeypatch):
    from test_api import BalanceProvider

    monkeypatch.setattr(ipc, "DeepSeekProvider", lambda _: BalanceProvider())
    assert ipc.engine_request("/quota", "test-key", "", tmp_path) == {
        "status": 200, "data": {"balance": 12.5},
    }


def test_invalid_text_and_path_return_rest_shaped_errors(tmp_path):
    result = ipc.engine_request("/songs/generate", "test-key", "x", tmp_path)
    assert result["status"] == 422
    assert result["data"]["detail"][0]["loc"] == ["body", "text"]
    assert ipc.engine_request("/unknown", "", "", tmp_path) == {
        "status": 404, "data": {"detail": "Not Found"},
    }


def test_stdio_protocol_returns_safe_error_for_malformed_input(tmp_path):
    output = io.BytesIO()
    ipc.serve(io.BytesIO(b"not-json-dummy-value"), output, tmp_path)
    assert json.loads(output.getvalue())["status"] == 400
    assert b"dummy-value" not in output.getvalue()

@pytest.mark.parametrize('failure', ['timeout', 'invalid'])
def test_desktop_never_substitutes_template_for_failed_request(failure, tmp_path, monkeypatch):
    def handler(request):
        if failure == 'timeout':
            raise httpx.ReadTimeout('request timed out')
        return httpx.Response(200, json={'choices': [{'message': {'content': '{}'}}]})

    with httpx.Client(base_url='https://example.invalid', transport=httpx.MockTransport(handler)) as client:
        monkeypatch.setattr(ipc, 'DeepSeekProvider', lambda key: DeepSeekProvider(key, client=client))
        result = ipc.engine_request('/songs/generate', 'test-key', '晚风吹过', tmp_path)
    assert result['status'] == 502
    assert not list(tmp_path.glob('*.json'))

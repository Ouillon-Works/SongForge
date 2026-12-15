import json

import httpx
import pytest

from songforge_engine.llm.deepseek import DeepSeekProvider
from songforge_engine.llm.provider import LLMAPIError, LLMOutputError, QuotaExceededError


@pytest.fixture
def make_provider(request):
    clients = []

    def factory(responses, **kwargs):
        requests = []
        seq = iter(responses)

        def handler(outgoing: httpx.Request) -> httpx.Response:
            requests.append(outgoing)
            return next(seq)

        client = httpx.Client(
            transport=httpx.MockTransport(handler),
            base_url="https://api.deepseek.com",
        )
        clients.append(client)
        return DeepSeekProvider("k", client=client, **kwargs), requests

    request.addfinalizer(lambda: [client.close() for client in clients])
    return factory


def _ok(content: str) -> httpx.Response:
    return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})


def test_chat_json_parses_and_validates(make_provider):
    provider, _ = make_provider([_ok('{"a": 1}')])
    out = provider.chat_json("s", "u", lambda d: d if "a" in d else None)
    assert out == {"a": 1}


def test_chat_json_retries_on_bad_json(make_provider):
    provider, _ = make_provider([_ok("not json"), _ok('{"b": 2}')])
    out = provider.chat_json("s", "u", lambda d: d)
    assert out == {"b": 2}


def test_chat_json_retries_on_validator_rejection(make_provider):
    provider, _ = make_provider([_ok('{"wrong": 1}'), _ok('{"ok": 1}')])
    out = provider.chat_json("s", "u", lambda d: d if "ok" in d else None)
    assert out == {"ok": 1}


def test_chat_json_rejects_truthy_non_dict_validator_results(make_provider):
    provider, requests = make_provider([_ok('{"value": 1}')] * 3, max_retries=3)
    with pytest.raises(LLMOutputError):
        provider.chat_json("s", "u", lambda d: "ok")
    assert len(requests) == 3


def test_chat_json_exhausts_retries(make_provider):
    provider, _ = make_provider([_ok("x"), _ok("y"), _ok("z")], max_retries=3)
    with pytest.raises(LLMOutputError):
        provider.chat_json("s", "u", lambda d: d)


def test_402_raises_quota_error(make_provider):
    provider, _ = make_provider([httpx.Response(402, json={"error": "Insufficient Balance"})])
    with pytest.raises(QuotaExceededError):
        provider.chat_json("s", "u", lambda d: d)


def test_non_retryable_400_fails_fast(make_provider):
    provider, requests = make_provider([httpx.Response(400, json={"error": "bad request"})] * 3)
    with pytest.raises(LLMAPIError):
        provider.chat_json("s", "u", lambda d: d)
    assert len(requests) == 1


@pytest.mark.parametrize("status", [408, 425, 429, 500])
def test_retryable_http_errors_retry(make_provider, status):
    provider, requests = make_provider(
        [httpx.Response(status), httpx.Response(status)],
        max_retries=2,
    )
    with pytest.raises(LLMAPIError):
        provider.chat_json("s", "u", lambda d: d)
    assert len(requests) == 2


def test_balance_402_raises_quota_error(make_provider):
    provider, _ = make_provider([httpx.Response(402, json={"error": "Insufficient Balance"})])
    with pytest.raises(QuotaExceededError):
        provider.balance()


def test_balance(make_provider):
    provider, _ = make_provider([
        httpx.Response(200, json={"balance_infos": [{"currency": "CNY", "total_balance": "17.45"}]})
    ])
    assert provider.balance() == 17.45


def test_outgoing_chat_request_details(make_provider):
    provider, requests = make_provider([_ok('{"ok": 1}')])
    provider.chat_json("s", "u", lambda d: d)

    assert len(requests) == 1
    outgoing = requests[0]
    assert outgoing.url.path == "/chat/completions"
    assert outgoing.headers["Authorization"] == "Bearer k"
    payload = json.loads(outgoing.content)
    assert payload["model"] == "deepseek-flash"
    assert payload["response_format"] == {"type": "json_object"}


def test_config_api_key_is_lazy(monkeypatch):
    import songforge_engine.config as config

    calls = []
    sentinel = object()
    monkeypatch.setattr(config, "load_dotenv", lambda path: calls.append(path))
    monkeypatch.setattr(config, "_DEEPSEEK_API_KEY", None, raising=False)
    monkeypatch.setattr(config.os.environ, "get", lambda *args, **kwargs: sentinel)

    from songforge_engine.config import DEEPSEEK_API_KEY

    assert DEEPSEEK_API_KEY is sentinel
    assert len(calls) == 1
    assert config.DEEPSEEK_API_KEY is sentinel
    assert len(calls) == 1

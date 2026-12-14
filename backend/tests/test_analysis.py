import pytest

from app.services import sentiment_service
from app.services.sentiment_service import AnalysisError, parse_llm_output


def test_successful_analysis(client):
    response = client.post("/api/analyze", json={"text": "I love this product"})
    assert response.status_code == 200
    body = response.json()
    assert body["sentiment"] == "Positive"
    assert 0 <= body["confidence"] <= 100
    assert client.get("/api/analyses").json()[0]["id"] == body["id"]  # stored as history


def test_ai_api_failure_returns_safe_error(client, fake_llm):
    fake_llm.error = sentiment_service.AnalysisUnavailableError("secret internal detail")
    response = client.post("/api/analyze", json={"text": "hello"})
    assert response.status_code == 503
    assert "secret" not in response.text  # internal details never leak


def test_ai_timeout_returns_504(client, fake_llm):
    fake_llm.error = sentiment_service.AnalysisTimeoutError("slow")
    assert client.post("/api/analyze", json={"text": "hello"}).status_code == 504


def test_empty_text_is_rejected(client):
    assert client.post("/api/analyze", json={"text": "  "}).status_code == 422


@pytest.mark.parametrize(
    "raw",
    [
        None,
        "",
        "not json at all",
        '{"sentiment": "Happy", "confidence": 80, "emotion": "joy", "explanation": "x", "recommendation": "y"}',
        '{"sentiment": "Positive", "confidence": 150, "emotion": "joy", "explanation": "x", "recommendation": "y"}',
        '{"sentiment": "Positive"}',
    ],
)
def test_invalid_llm_response_is_rejected(raw):
    with pytest.raises(AnalysisError):
        parse_llm_output(raw)


def test_valid_llm_response_is_parsed():
    raw = (
        '{"sentiment": "Neutral", "confidence": 40, "emotion": "neutral", "explanation": "Too short.",'
        ' "key_phrases": ["ok", " "], "recommendation": "Ask for details."}'
    )
    result = parse_llm_output(raw)
    assert result.sentiment == "Neutral"
    assert result.key_phrases == ["ok"]  # blank phrases dropped


def test_stats(client):
    client.post("/api/feedback", json={"name": "A", "email": "a@example.com", "message": "Great"})
    stats = client.get("/api/stats").json()
    assert stats["total_feedback"] >= 1
    assert set(stats["sentiment_counts"]) == {"Positive", "Negative", "Neutral"}

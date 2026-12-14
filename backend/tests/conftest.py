"""Test setup: a throwaway SQLite database and a fake LLM.

DATABASE_URL must be set BEFORE the app is imported, because the engine is
created at import time. Gemini is never called in tests: each test decides
what the fake `analyze_sentiment` returns or raises.
"""

import os
import tempfile

_db_file = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_db_file}"
os.environ["GEMINI_API_KEY"] = "test-key"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.schemas.analysis import SentimentResult  # noqa: E402
from app.services import sentiment_service  # noqa: E402

POSITIVE = SentimentResult(
    sentiment="Positive",
    confidence=90,
    emotion="joy",
    explanation="Clear praise.",
    key_phrases=["love it"],
    recommendation="Thank the customer.",
)


@pytest.fixture
def fake_llm(monkeypatch):
    """Replace the real Gemini call. Set fake_llm.result or fake_llm.error."""

    class Fake:
        result = POSITIVE
        error: Exception | None = None

        async def __call__(self, text: str) -> SentimentResult:
            if self.error:
                raise self.error
            return self.result

    fake = Fake()
    monkeypatch.setattr(sentiment_service, "analyze_sentiment", fake)
    return fake


@pytest.fixture
def client(fake_llm):
    with TestClient(app) as test_client:  # `with` runs startup (creates tables)
        yield test_client

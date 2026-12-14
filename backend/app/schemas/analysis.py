"""Models for AI sentiment analysis.

`SentimentResult` is BOTH the JSON schema we ask Gemini to follow and the
validator we run on its reply. The model is asked for structured output, but
we never trust it blindly: anything that doesn't fit this model is rejected.
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TEXT_MAX_LENGTH = 2000


class SentimentResult(BaseModel):
    sentiment: Literal["Positive", "Negative", "Neutral"]
    # Model's self-reported confidence: NOT a calibrated probability.
    confidence: int = Field(ge=0, le=100)
    emotion: str = Field(min_length=1, max_length=50)
    explanation: str = Field(min_length=1, max_length=600)
    key_phrases: list[str] = Field(default_factory=list, max_length=10)
    recommendation: str = Field(min_length=1, max_length=600)


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    text: str = Field(min_length=1, max_length=TEXT_MAX_LENGTH)


class AnalysisOut(SentimentResult):
    """A stored standalone analysis (history)."""

    id: int
    text: str
    model: str
    created_at: datetime

"""Pydantic models for feedback: what clients may send, and what we return.

Request and response models are separate on purpose: clients must never be
able to set server-owned fields such as `id`, `created_at` or
`analysis_status`.
"""

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.analysis import SentimentResult

NAME_MAX_LENGTH = 100
MESSAGE_MAX_LENGTH = 2000


class AnalysisStatus(str, Enum):
    """Lifecycle of the AI analysis attached to a feedback record."""

    PENDING = "pending"  # saved, analysis not finished yet
    COMPLETED = "completed"  # analysis stored on the record
    FAILED = "failed"  # AI call failed; the feedback itself is still saved


class FeedbackCreate(BaseModel):
    """Body of POST /api/feedback."""

    model_config = ConfigDict(
        str_strip_whitespace=True,  # "   " becomes "" and then fails min_length
        extra="forbid",  # reject unknown fields, e.g. a client-sent "analysis_status"
    )

    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)
    email: EmailStr
    message: str = Field(min_length=1, max_length=MESSAGE_MAX_LENGTH)

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, value: object) -> object:
        # EmailStr validates the raw string, so trim it ourselves first.
        return value.strip() if isinstance(value, str) else value


class FeedbackOut(BaseModel):
    """One feedback record as returned by the API."""

    id: int
    name: str
    email: str
    message: str
    created_at: datetime
    analysis_status: AnalysisStatus
    analysis: SentimentResult | None = None


class FeedbackList(BaseModel):
    """A page of feedback records plus the information needed to paginate."""

    items: list[FeedbackOut]
    total: int
    limit: int
    skip: int

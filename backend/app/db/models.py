"""Database tables.

feedback  - user submissions; AI analysis columns are filled in later by a
            background task (analysis_status tracks progress).
analyses  - history of standalone analyzer requests.
"""

from datetime import UTC, datetime

from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


def utc_now() -> datetime:
    return datetime.now(UTC)


class Feedback(Base):
    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254))
    message: Mapped[str] = mapped_column(Text)
    # Indexed: history is always listed newest first.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, index=True)

    # Indexed: the dashboard counts records by status.
    analysis_status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    sentiment: Mapped[str | None] = mapped_column(String(10), index=True)
    confidence: Mapped[int | None] = mapped_column(Integer)
    emotion: Mapped[str | None] = mapped_column(String(50))
    explanation: Mapped[str | None] = mapped_column(Text)
    key_phrases: Mapped[list | None] = mapped_column(JSON)
    recommendation: Mapped[str | None] = mapped_column(Text)
    analysis_error: Mapped[str | None] = mapped_column(String(200))
    analyzed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Analysis(Base):
    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)
    sentiment: Mapped[str] = mapped_column(String(10), index=True)
    confidence: Mapped[int] = mapped_column(Integer)
    emotion: Mapped[str] = mapped_column(String(50))
    explanation: Mapped[str] = mapped_column(Text)
    key_phrases: Mapped[list] = mapped_column(JSON)
    recommendation: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, index=True)

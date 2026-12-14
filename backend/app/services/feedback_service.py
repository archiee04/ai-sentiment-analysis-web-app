"""Business logic and database access for feedback.

Routes stay thin (HTTP in, HTTP out); everything about how feedback is stored,
read and analysed lives here, so it can be tested without HTTP.
"""

import logging
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import SessionLocal
from app.db.models import Feedback
from app.schemas.analysis import SentimentResult
from app.schemas.feedback import AnalysisStatus, FeedbackCreate, FeedbackList, FeedbackOut
from app.services import sentiment_service

logger = logging.getLogger(__name__)


def as_utc(value: datetime | None) -> datetime | None:
    """SQLite drops timezone info; every timestamp we store is UTC."""
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


def to_feedback_out(row: Feedback) -> FeedbackOut:
    analysis = None
    if row.analysis_status == AnalysisStatus.COMPLETED.value and row.sentiment:
        analysis = SentimentResult(
            sentiment=row.sentiment,
            confidence=row.confidence,
            emotion=row.emotion,
            explanation=row.explanation,
            key_phrases=row.key_phrases or [],
            recommendation=row.recommendation,
        )
    return FeedbackOut(
        id=row.id,
        name=row.name,
        email=row.email,
        message=row.message,
        created_at=as_utc(row.created_at),
        analysis_status=row.analysis_status,
        analysis=analysis,
    )


async def create_feedback(session: AsyncSession, data: FeedbackCreate) -> FeedbackOut:
    # Saved as "pending": the AI analysis runs afterwards, separately, and can
    # never cause this insert to be rolled back or lost.
    row = Feedback(**data.model_dump(), analysis_status=AnalysisStatus.PENDING.value)
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return to_feedback_out(row)


async def list_feedback(session: AsyncSession, limit: int, skip: int) -> FeedbackList:
    rows = await session.scalars(
        select(Feedback).order_by(Feedback.created_at.desc(), Feedback.id.desc()).offset(skip).limit(limit)
    )
    total = await session.scalar(select(func.count()).select_from(Feedback))
    return FeedbackList(items=[to_feedback_out(r) for r in rows], total=total or 0, limit=limit, skip=skip)


async def get_feedback(session: AsyncSession, feedback_id: int) -> FeedbackOut | None:
    row = await session.get(Feedback, feedback_id)
    return to_feedback_out(row) if row else None


async def analyze_feedback(session: AsyncSession, feedback_id: int) -> FeedbackOut | None:
    """Run AI analysis for one record and store the outcome on it.
    Never raises for AI failures: they are recorded as status 'failed'."""
    row = await session.get(Feedback, feedback_id)
    if row is None:
        return None
    try:
        result = await sentiment_service.analyze_sentiment(row.message)
    except sentiment_service.AnalysisError as exc:
        row.analysis_status = AnalysisStatus.FAILED.value
        row.analysis_error = exc.public_message[:200]
    else:
        row.analysis_status = AnalysisStatus.COMPLETED.value
        row.sentiment = result.sentiment
        row.confidence = result.confidence
        row.emotion = result.emotion
        row.explanation = result.explanation
        row.key_phrases = result.key_phrases
        row.recommendation = result.recommendation
        row.analysis_error = None
        row.analyzed_at = datetime.now(UTC)
    await session.commit()
    await session.refresh(row)
    return to_feedback_out(row)


async def analyze_feedback_in_background(feedback_id: int) -> None:
    """Entry point for FastAPI BackgroundTasks. Runs after the response is
    sent, so it opens its own session (the request's session is closed)."""
    try:
        async with SessionLocal() as session:
            await analyze_feedback(session, feedback_id)
    except Exception:
        # Database trouble: the record simply stays 'pending' and can be retried.
        logger.exception("Background analysis failed for feedback %s", feedback_id)

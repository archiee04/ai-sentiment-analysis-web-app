"""Dashboard statistics, computed in the database with GROUP BY
(the database counts; Python never loads every row)."""

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Feedback
from app.schemas.analysis import AnalysisOut
from app.schemas.feedback import FeedbackOut
from app.services import analysis_service, feedback_service


class Stats(BaseModel):
    total_feedback: int
    analyzed: int
    pending: int
    failed: int
    sentiment_counts: dict[str, int]
    recent_feedback: list[FeedbackOut]
    recent_analyses: list[AnalysisOut]


async def get_stats(session: AsyncSession) -> Stats:
    status_rows = await session.execute(
        select(Feedback.analysis_status, func.count()).group_by(Feedback.analysis_status)
    )
    by_status = dict(status_rows.all())

    # Only completed analyses count towards the sentiment distribution.
    sentiment_rows = await session.execute(
        select(Feedback.sentiment, func.count())
        .where(Feedback.analysis_status == "completed")
        .group_by(Feedback.sentiment)
    )
    sentiment_counts = {"Positive": 0, "Negative": 0, "Neutral": 0}
    for sentiment, count in sentiment_rows.all():
        if sentiment in sentiment_counts:
            sentiment_counts[sentiment] = count

    recent = await feedback_service.list_feedback(session, limit=5, skip=0)
    return Stats(
        total_feedback=sum(by_status.values()),
        analyzed=by_status.get("completed", 0),
        pending=by_status.get("pending", 0),
        failed=by_status.get("failed", 0),
        sentiment_counts=sentiment_counts,
        recent_feedback=recent.items,
        recent_analyses=await analysis_service.list_analyses(session, limit=5),
    )

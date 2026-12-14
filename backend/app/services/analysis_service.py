"""Standalone analyzer: call the LLM, persist the result as history."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.models import Analysis
from app.schemas.analysis import AnalysisOut
from app.services import sentiment_service
from app.services.feedback_service import as_utc


def to_analysis_out(row: Analysis) -> AnalysisOut:
    return AnalysisOut(
        id=row.id,
        text=row.text,
        sentiment=row.sentiment,
        confidence=row.confidence,
        emotion=row.emotion,
        explanation=row.explanation,
        key_phrases=row.key_phrases or [],
        recommendation=row.recommendation,
        model=row.model,
        created_at=as_utc(row.created_at),
    )


async def analyze_and_store(session: AsyncSession, text: str) -> AnalysisOut:
    # Raises AnalysisError on LLM failure -> mapped to 502/503/504 by the API.
    result = await sentiment_service.analyze_sentiment(text)
    row = Analysis(text=text, model=get_settings().gemini_model, **result.model_dump())
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return to_analysis_out(row)


async def list_analyses(session: AsyncSession, limit: int) -> list[AnalysisOut]:
    rows = await session.scalars(select(Analysis).order_by(Analysis.created_at.desc(), Analysis.id.desc()).limit(limit))
    return [to_analysis_out(r) for r in rows]

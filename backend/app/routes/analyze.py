from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_session
from app.schemas.analysis import AnalysisOut, AnalyzeRequest
from app.services import analysis_service

router = APIRouter(tags=["analysis"])

Session = Annotated[AsyncSession, Depends(get_session)]


@router.post("/analyze", response_model=AnalysisOut)
async def analyze_text(payload: AnalyzeRequest, session: Session) -> AnalysisOut:
    # Synchronous on purpose: the user is waiting for this answer.
    # LLM failures become 502/503/504 via the AnalysisError handler.
    return await analysis_service.analyze_and_store(session, payload.text)


@router.get("/analyses", response_model=list[AnalysisOut])
async def analysis_history(session: Session, limit: Annotated[int, Query(ge=1, le=100)] = 10) -> list[AnalysisOut]:
    return await analysis_service.list_analyses(session, limit)

"""HTTP layer for feedback. Each handler only: validate input (done by
FastAPI + Pydantic), call the service, translate the result to HTTP."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_session
from app.schemas.feedback import FeedbackCreate, FeedbackList, FeedbackOut
from app.services import feedback_service

router = APIRouter(prefix="/feedback", tags=["feedback"])

Session = Annotated[AsyncSession, Depends(get_session)]


@router.post("", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
async def submit_feedback(
    payload: FeedbackCreate, session: Session, response: Response, background_tasks: BackgroundTasks
) -> FeedbackOut:
    # 1) Save first. Once this returns, the feedback is safe.
    feedback = await feedback_service.create_feedback(session, payload)
    # 2) AI analysis runs AFTER the response is sent; an AI outage only marks
    #    the record 'failed', it can never lose it.
    background_tasks.add_task(feedback_service.analyze_feedback_in_background, feedback.id)
    response.headers["Location"] = f"/api/feedback/{feedback.id}"
    return feedback


@router.get("", response_model=FeedbackList)
async def list_feedback(
    session: Session,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    skip: Annotated[int, Query(ge=0)] = 0,
) -> FeedbackList:
    return await feedback_service.list_feedback(session, limit=limit, skip=skip)


@router.get("/{feedback_id}", response_model=FeedbackOut)
async def get_feedback(feedback_id: int, session: Session) -> FeedbackOut:
    feedback = await feedback_service.get_feedback(session, feedback_id)
    if feedback is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback not found")
    return feedback


@router.post("/{feedback_id}/analyze", response_model=FeedbackOut)
async def retry_analysis(feedback_id: int, session: Session) -> FeedbackOut:
    """Re-run AI analysis for a record (e.g. one that failed during an outage)."""
    feedback = await feedback_service.analyze_feedback(session, feedback_id)
    if feedback is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback not found")
    return feedback

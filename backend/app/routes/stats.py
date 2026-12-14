from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_session
from app.services.stats_service import Stats, get_stats

router = APIRouter(tags=["stats"])


@router.get("/stats", response_model=Stats)
async def stats(session: Annotated[AsyncSession, Depends(get_session)]) -> Stats:
    return await get_stats(session)

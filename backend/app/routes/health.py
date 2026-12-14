from fastapi import APIRouter

from app.db.database import ping_database

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Liveness + dependency check, used by us and by the hosting platform."""
    database_ok = await ping_database()
    return {
        "status": "ok",
        "database": "connected" if database_ok else "unreachable",
    }

"""Database engine and sessions (SQLAlchemy 2.0, async).

The same code runs on SQLite (local) and PostgreSQL (production): only
DATABASE_URL changes. One engine (with its connection pool) is shared by the
whole app; each request gets its own short-lived session.
"""

import logging
from collections.abc import AsyncIterator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    pass


def normalize_database_url(url: str) -> tuple[str, dict]:
    """Hosted Postgres providers hand out 'postgres://...?sslmode=require'.
    SQLAlchemy's async driver needs 'postgresql+asyncpg://' and an ssl arg."""
    connect_args: dict = {}
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://"):]
    if url.startswith("postgresql+asyncpg://") and "sslmode=" in url:
        base, _, query = url.partition("?")
        params = [p for p in query.split("&") if p and not p.startswith(("sslmode=", "channel_binding="))]
        url = base + ("?" + "&".join(params) if params else "")
        connect_args["ssl"] = True
    return url, connect_args


_url, _connect_args = normalize_database_url(get_settings().database_url)
engine: AsyncEngine = create_async_engine(_url, connect_args=_connect_args, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: one session per request, always closed afterwards."""
    async with SessionLocal() as session:
        yield session


async def init_db() -> None:
    """Create tables if they don't exist. (A real project would use Alembic
    migrations; create_all is enough for this assignment.)"""
    from app.db import models  # noqa: F401  (registers the tables on Base)

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database ready (%s)", engine.url.get_backend_name())
    except Exception:
        logger.error("Could not initialise the database", exc_info=True)


async def ping_database() -> bool:
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return True
    except Exception:
        logger.warning("Database ping failed", exc_info=True)
        return False

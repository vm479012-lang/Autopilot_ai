"""Database configuration for AutoPilot AI.

Uses SQLite by default (development). The database file lives at
``backend/data/autopilot.db`` and is created automatically on startup.

The connection URL can be overridden with the ``DATABASE_URL`` environment
variable (e.g. ``postgresql://user:pass@host/dbname`` for production).
"""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# backend/ directory (this file lives in backend/app/)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_DB_DIR = os.path.join(BASE_DIR, "data")
DEFAULT_DB_PATH = os.path.join(DEFAULT_DB_DIR, "autopilot.db")

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")

# SQLite needs check_same_thread=False because FastAPI serves requests from
# a thread pool, and the connection may be used from a different thread.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Base = declarative_base()


def init_db() -> None:
    """Create the database directory (SQLite default) and all tables."""
    if DATABASE_URL.startswith("sqlite"):
        os.makedirs(os.path.dirname(DEFAULT_DB_PATH), exist_ok=True)
    # Import models so they are registered on Base.metadata before create_all.
    from backend.app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_sqlite_columns()


def _migrate_sqlite_columns() -> None:
    """Add columns introduced after the initial schema to existing SQLite tables.

    ``create_all`` only creates missing tables, not missing columns, so any
    column added to a model later needs an explicit ``ALTER TABLE`` for
    databases created before the change.
    """
    from sqlalchemy import inspect, text

    inspector = inspect(engine)
    if "dashboards" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("dashboards")}
    if "analysis_metadata" not in existing:
        with engine.connect() as conn:
            conn.execute(
                text("ALTER TABLE dashboards ADD COLUMN analysis_metadata JSON DEFAULT '{}'")
            )
            conn.commit()
    # Backfill analysis_metadata for dashboards created before this column
    # existed, using the linked task's stored analysis metadata when available
    # so report regeneration still works on pre-existing dashboards.
    with engine.connect() as conn:
        rows = conn.execute(
            text(
                "SELECT d.id, t.analysis_metadata FROM dashboards d "
                "LEFT JOIN tasks t ON d.task_id = t.id "
                "WHERE (d.analysis_metadata IS NULL OR d.analysis_metadata = '{}') "
                "AND t.analysis_metadata IS NOT NULL AND t.analysis_metadata != '{}'"
            )
        ).all()
        for dash_id, task_meta in rows:
            conn.execute(
                text("UPDATE dashboards SET analysis_metadata = :m WHERE id = :i"),
                {"m": task_meta, "i": dash_id},
            )
        conn.commit()


def get_db():
    """FastAPI dependency that yields a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

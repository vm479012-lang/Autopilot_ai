"""SQLAlchemy ORM models for AutoPilot AI.

Entities:
- Task: one record per successfully completed CSV analysis run.
- Dashboard: one record per generated dashboard (linked to its task).
- Report: one detailed analytical report per generated dashboard
  (linked to its dashboard and task).

All use JSON columns to store analysis metadata / the full dashboard and
report payloads, so no analytics are ever hardcoded.
"""

from datetime import datetime, timezone

from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from backend.app.database import Base


def utcnow() -> datetime:
    """Current UTC time as a naive datetime (SQLite friendly)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Task(Base):
    """A completed (or failed) CSV analysis task."""

    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(64), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=False, default="")
    filename = Column(String(255), nullable=False, default="")
    status = Column(String(32), nullable=False, default="completed")
    rows = Column(Integer, nullable=False, default=0)
    columns = Column(Integer, nullable=False, default=0)
    missing_values = Column(Integer, nullable=False, default=0)
    duplicates = Column(Integer, nullable=False, default=0)
    analysis_metadata = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    completed_at = Column(DateTime, nullable=False, default=utcnow)

    dashboard = relationship(
        "Dashboard", back_populates="task", uselist=False, cascade="all, delete-orphan"
    )


class Dashboard(Base):
    """A dashboard generated from a dataset. Stores the full render payload."""

    __tablename__ = "dashboards"

    id = Column(Integer, primary_key=True, index=True)
    dashboard_id = Column(String(64), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False, default="")
    dataset_filename = Column(String(255), nullable=False, default="")
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    task_description = Column(Text, nullable=False, default="")
    records = Column(Integer, nullable=False, default=0)
    columns = Column(Integer, nullable=False, default=0)
    missing_values = Column(Integer, nullable=False, default=0)
    duplicates = Column(Integer, nullable=False, default=0)
    completeness = Column(Integer, nullable=False, default=0)
    numeric_columns = Column(JSON, nullable=False, default=list)
    categorical_columns = Column(JSON, nullable=False, default=list)
    payload = Column(JSON, nullable=False, default=dict)
    analysis_metadata = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    task = relationship("Task", back_populates="dashboard")
    report = relationship(
        "Report", back_populates="dashboard", uselist=False, cascade="all, delete-orphan"
    )


class Report(Base):
    """A detailed analytical report generated for a dashboard.

    One report per dashboard (``dashboard_id`` is unique) so duplicates are
    prevented. Linked to the originating dashboard (cascade delete) and the
    originating task. The full report structure lives in the JSON ``content``
    column, computed deterministically from the real analysis results.
    """

    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(String(64), unique=True, index=True, nullable=False)
    # String dashboard id (matches Dashboard.dashboard_id) for easy lookups.
    # Unique -> at most one report per dashboard.
    dashboard_id = Column(String(64), unique=True, index=True, nullable=False)
    # Integer FK for the proper database relationship + cascade delete.
    dashboard_pk = Column(Integer, ForeignKey("dashboards.id"), nullable=False)
    title = Column(String(255), nullable=False)
    dataset_filename = Column(String(255), nullable=False, default="")
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    task_description = Column(Text, nullable=False, default="")
    summary = Column(Text, nullable=False, default="")
    records = Column(Integer, nullable=False, default=0)
    columns = Column(Integer, nullable=False, default=0)
    content = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    dashboard = relationship("Dashboard", back_populates="report")
    task = relationship("Task")

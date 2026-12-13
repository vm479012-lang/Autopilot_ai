"""Pydantic schemas for AutoPilot AI API responses."""

from typing import Dict, List, Optional

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    """Lightweight dashboard representation used in list views."""

    id: int
    dashboard_id: str
    title: str
    description: str
    dataset_filename: str
    records: int
    columns: int
    missing_values: int
    duplicates: int
    completeness: int
    created_at: str


class DashboardOut(DashboardSummary):
    """Full dashboard representation, including the stored render payload."""

    numeric_columns: List[str]
    categorical_columns: List[str]
    payload: Dict


class TaskOut(BaseModel):
    """A persisted task record."""

    id: int
    task_id: str
    description: str
    filename: str
    status: str
    rows: int
    columns: int
    missing_values: int
    duplicates: int
    dashboard_id: Optional[str] = None
    created_at: str
    completed_at: str


class DashboardListResponse(BaseModel):
    count: int
    dashboards: List[DashboardSummary]


class TaskListResponse(BaseModel):
    count: int
    tasks: List[TaskOut]


class DashboardCreateResponse(BaseModel):
    success: bool
    dashboard: DashboardOut


class DashboardDeleteResponse(BaseModel):
    success: bool
    deleted_id: str

import json
import random
import time
from contextlib import asynccontextmanager
from typing import Dict, Any

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.app.database import get_db, init_db
from backend.app.models import Dashboard, Task
from backend.app.schemas import (
    DashboardDeleteResponse,
    DashboardListResponse,
    DashboardSummary,
    TaskListResponse,
    TaskOut,
)
from backend.app.services.ai_planner import generate_plan
from backend.app.services.csv_analyzer import analyze_csv
from backend.app.services.dashboard_generator import generate_dashboard_config


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup (SQLite by default, DATABASE_URL override).
    init_db()
    yield


app = FastAPI(title="AutoPilot AI Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PlanRequest(BaseModel):
    task: str
    dataset: Dict[str, Any]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _new_id(prefix: str) -> str:
    return f"{prefix}-{int(time.time() * 1000)}-{random.randint(1000, 9999)}"


def _dashboard_summary(d: Dashboard) -> dict:
    return {
        "id": d.id,
        "dashboard_id": d.dashboard_id,
        "title": d.title,
        "description": d.description,
        "dataset_filename": d.dataset_filename,
        "records": d.records,
        "columns": d.columns,
        "missing_values": d.missing_values,
        "duplicates": d.duplicates,
        "completeness": d.completeness,
        "created_at": d.created_at.isoformat() if d.created_at else "",
    }


def _dashboard_out(d: Dashboard) -> dict:
    return {
        **_dashboard_summary(d),
        "numeric_columns": d.numeric_columns or [],
        "categorical_columns": d.categorical_columns or [],
        "payload": d.payload or {},
    }


def _task_out(t: Task) -> dict:
    return {
        "id": t.id,
        "task_id": t.task_id,
        "description": t.description,
        "filename": t.filename,
        "status": t.status,
        "rows": t.rows,
        "columns": t.columns,
        "missing_values": t.missing_values,
        "duplicates": t.duplicates,
        "dashboard_id": t.dashboard.dashboard_id if t.dashboard else None,
        "created_at": t.created_at.isoformat() if t.created_at else "",
        "completed_at": t.completed_at.isoformat() if t.completed_at else "",
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Backend is running"}


@app.post("/api/analyze-csv")
def api_analyze_csv(
    file: UploadFile = File(...),
    task: str = Form(None),
    db: Session = Depends(get_db),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    try:
        metadata = analyze_csv(file.file, file.filename)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CSV analysis failed: {str(e)}")

    # Persist the completed task so it survives restarts and refreshes.
    try:
        task_record = Task(
            task_id=_new_id("TSK"),
            description=task or file.filename,
            filename=file.filename,
            status="completed",
            rows=metadata["rows"],
            columns=metadata["columns"],
            missing_values=metadata["missing_values"],
            duplicates=metadata["duplicates"],
            analysis_metadata=metadata,
        )
        db.add(task_record)
        db.commit()
        db.refresh(task_record)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to persist task: {str(e)}")

    return {"success": True, "metadata": metadata, "task_id": task_record.task_id}


@app.post("/api/dashboard")
def api_generate_dashboard(
    file: UploadFile = File(...),
    task: str = Form(None),
    metadata: str = Form(...),
    task_id: str = Form(None),
    db: Session = Depends(get_db),
):
    try:
        meta_dict = json.loads(metadata)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid metadata JSON")

    # Generate the full dashboard configuration with real Pandas (no AI required).
    try:
        dashboard_config = generate_dashboard_config(file.file, file.filename, task or "", meta_dict)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dashboard generation failed: {str(e)}")

    # Persist the dashboard (and link it to the originating task when provided).
    try:
        record = Dashboard(
            dashboard_id=dashboard_config["id"],
            title=dashboard_config["title"],
            description=dashboard_config["description"],
            dataset_filename=file.filename,
            task_description=task or "",
            records=int(dashboard_config["records"]),
            columns=int(dashboard_config["cols"]),
            missing_values=meta_dict.get("missing_values", 0),
            duplicates=meta_dict.get("duplicates", 0),
            completeness=dashboard_config["quality"]["completeness"],
            numeric_columns=meta_dict.get("numeric_columns", []),
            categorical_columns=meta_dict.get("categorical_columns", []),
            payload=dashboard_config,
        )
        if task_id:
            task_record = db.query(Task).filter(Task.task_id == task_id).first()
            if task_record is not None:
                record.task_id = task_record.id
        db.add(record)
        db.commit()
        db.refresh(record)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to persist dashboard: {str(e)}")

    return {"success": True, "dashboard": dashboard_config}


@app.get("/api/dashboards", response_model=DashboardListResponse)
def api_list_dashboards(db: Session = Depends(get_db)):
    records = db.query(Dashboard).order_by(Dashboard.created_at.desc(), Dashboard.id.desc()).all()
    dashboards = [_dashboard_summary(d) for d in records]
    return {"count": len(dashboards), "dashboards": dashboards}


@app.get("/api/dashboards/{dashboard_id}")
def api_get_dashboard(dashboard_id: str, db: Session = Depends(get_db)):
    record = db.query(Dashboard).filter(Dashboard.dashboard_id == dashboard_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Dashboard not found")
    return {"success": True, "dashboard": _dashboard_out(record)}


@app.delete("/api/dashboards/{dashboard_id}", response_model=DashboardDeleteResponse)
def api_delete_dashboard(dashboard_id: str, db: Session = Depends(get_db)):
    record = db.query(Dashboard).filter(Dashboard.dashboard_id == dashboard_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Dashboard not found")
    db.delete(record)
    db.commit()
    return {"success": True, "deleted_id": dashboard_id}


@app.get("/api/tasks", response_model=TaskListResponse)
def api_list_tasks(db: Session = Depends(get_db)):
    records = db.query(Task).order_by(Task.created_at.desc(), Task.id.desc()).all()
    tasks = [_task_out(t) for t in records]
    return {"count": len(tasks), "tasks": tasks}


@app.post("/api/plan")
async def api_generate_plan(request: PlanRequest):
    try:
        plan = generate_plan(request.task, request.dataset)
        return {"success": True, "plan": plan}
    except Exception as e:
        err_msg = str(e)
        if "temporarily busy" in err_msg:
            raise HTTPException(status_code=503, detail=err_msg)
        raise HTTPException(status_code=500, detail=f"AI Planner failed: {err_msg}")

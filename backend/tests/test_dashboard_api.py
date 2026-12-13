"""Phase 1 backend tests: dashboard synchronization + SQLite persistence.

Run from the repository root:
    pytest backend/tests -v
"""

import os
import tempfile

# Use an isolated SQLite database for tests (must be set before the app is imported).
_TMP_DIR = tempfile.mkdtemp(prefix="autopilot_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR, 'test.db')}"

import io  # noqa: E402

from fastapi.testclient import TestClient  # noqa: E402

from backend.app.database import SessionLocal, engine, init_db  # noqa: E402
from backend.app.main import app  # noqa: E402

# "NORTH" is used instead of "NA" because pandas parses the literal
# string "NA" as a missing value by default.
CSV_CONTENT = "region,revenue,date\nNORTH,4500,2026-01-01\nEMEA,3200,2026-01-02\nAPAC,1800,2026-01-03\n"


def _csv_file(name="sales.csv", content=CSV_CONTENT):
    return {"file": (name, io.BytesIO(content.encode("utf-8")), "text/csv")}


def _metadata(content=CSV_CONTENT):
    import pandas as pd

    df = pd.read_csv(io.StringIO(content))
    return {
        "filename": "sales.csv",
        "rows": len(df),
        "columns": len(df.columns),
        "numeric_columns": df.select_dtypes(include="number").columns.tolist(),
        "categorical_columns": df.select_dtypes(include=["object", "str"]).columns.tolist(),
        "missing_values": int(df.isnull().sum().sum()),
        "duplicates": int(df.duplicated().sum()),
    }


def test_health():
    with TestClient(app) as client:
        resp = client.get("/api/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"


def test_analyze_csv_creates_persisted_task():
    with TestClient(app) as client:
        resp = client.post("/api/analyze-csv", files=_csv_file(), data={"task": "Analyze sales"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["success"] is True
        assert data["metadata"]["rows"] == 3
        assert data["metadata"]["columns"] == 3
        assert "task_id" in data and data["task_id"].startswith("TSK-")

        # Task must be persisted and listed by GET /api/tasks.
        tasks = client.get("/api/tasks").json()
        assert tasks["count"] >= 1
        task = next(t for t in tasks["tasks"] if t["task_id"] == data["task_id"])
        assert task["status"] == "completed"
        assert task["filename"] == "sales.csv"
        assert task["rows"] == 3
        assert task["columns"] == 3


def test_dashboard_create_and_retrieve():
    with TestClient(app) as client:
        meta = _metadata()
        resp = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "Create dashboard", "metadata": str(meta).replace("'", '"')},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["success"] is True
        dashboard = data["dashboard"]
        assert dashboard["id"].startswith("dash-")
        assert dashboard["records"] == "3"
        assert len(dashboard["kpis"]) >= 4
        assert dashboard["quality"]["missing"] == 0

        # Retrievable by id.
        got = client.get(f"/api/dashboards/{dashboard['id']}")
        assert got.status_code == 200
        assert got.json()["dashboard"]["dashboard_id"] == dashboard["id"]
        assert got.json()["dashboard"]["payload"]["kpis"] == dashboard["kpis"]

        # Listed in the collection.
        listing = client.get("/api/dashboards").json()
        assert listing["count"] >= 1
        assert any(d["dashboard_id"] == dashboard["id"] for d in listing["dashboards"])


def test_dashboard_newest_first():
    with TestClient(app) as client:
        meta = _metadata()
        ids = []
        for i in range(2):
            resp = client.post(
                "/api/dashboard",
                files=_csv_file(name=f"sales_{i}.csv"),
                data={"task": f"Dashboard {i}", "metadata": str(meta).replace("'", '"')},
            )
            ids.append(resp.json()["dashboard"]["id"])
        listing = client.get("/api/dashboards").json()
        listed_ids = [d["dashboard_id"] for d in listing["dashboards"]]
        assert listed_ids.index(ids[1]) < listed_ids.index(ids[0]), "newest dashboard must appear first"


def test_dashboard_delete():
    with TestClient(app) as client:
        meta = _metadata()
        resp = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "To be deleted", "metadata": str(meta).replace("'", '"')},
        )
        dash_id = resp.json()["dashboard"]["id"]

        del_resp = client.delete(f"/api/dashboards/{dash_id}")
        assert del_resp.status_code == 200
        assert del_resp.json()["deleted_id"] == dash_id

        gone = client.get(f"/api/dashboards/{dash_id}")
        assert gone.status_code == 404

        listing = client.get("/api/dashboards").json()
        assert all(d["dashboard_id"] != dash_id for d in listing["dashboards"])


def test_failed_analysis_does_not_create_dashboard():
    with TestClient(app) as client:
        before = client.get("/api/dashboards").json()["count"]
        # Empty CSV must fail and must not create a dashboard.
        resp = client.post(
            "/api/dashboard",
            files={"file": ("empty.csv", io.BytesIO(b""), "text/csv")},
            data={"task": "bad", "metadata": "{}"},
        )
        assert resp.status_code == 500
        after = client.get("/api/dashboards").json()["count"]
        assert after == before

        # A failing analysis must not create a completed task either.
        before_tasks = client.get("/api/tasks").json()["count"]
        resp2 = client.post("/api/analyze-csv", files={"file": ("empty.csv", io.BytesIO(b""), "text/csv")})
        assert resp2.status_code == 500
        after_tasks = client.get("/api/tasks").json()["count"]
        assert after_tasks == before_tasks


def test_quality_calculated_from_actual_data():
    # 2 rows x 3 columns = 6 cells, 1 missing value -> 83% completeness.
    # ("NORTH" is used instead of "NA" because pandas parses the literal
    #  string "NA" as a missing value by default.)
    content = "region,revenue,date\nNORTH,4500,\nEMEA,3200,2026-01-02\n"
    with TestClient(app) as client:
        meta = _metadata(content)
        assert meta["missing_values"] == 1
        resp = client.post(
            "/api/dashboard",
            files=_csv_file(name="missing.csv", content=content),
            data={"task": "Quality check", "metadata": str(meta).replace("'", '"')},
        )
        assert resp.status_code == 200
        quality = resp.json()["dashboard"]["quality"]
        assert quality["missing"] == 1
        assert quality["completeness"] == 83


def test_persistence_across_backend_restart():
    """Data must survive an engine teardown + re-initialization (restart)."""
    meta = _metadata()
    with TestClient(app) as client:
        resp = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "Persistence test", "metadata": str(meta).replace("'", '"')},
        )
        dash_id = resp.json()["dashboard"]["id"]

    # Simulate a backend restart: tear down the engine and re-initialize.
    engine.dispose()
    init_db()

    # Re-read from disk with a fresh session.
    from backend.app.models import Dashboard

    db = SessionLocal()
    try:
        record = db.query(Dashboard).filter(Dashboard.dashboard_id == dash_id).first()
        assert record is not None, "dashboard must survive backend restart"
        assert record.payload["records"] == "3"
    finally:
        db.close()


def test_dashboard_linked_to_task():
    with TestClient(app) as client:
        analyze = client.post("/api/analyze-csv", files=_csv_file(), data={"task": "Linked task"})
        task_id = analyze.json()["task_id"]

        meta = _metadata()
        dash = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "Linked dashboard", "metadata": str(meta).replace("'", '"'), "task_id": task_id},
        ).json()["dashboard"]

        task = next(t for t in client.get("/api/tasks").json()["tasks"] if t["task_id"] == task_id)
        assert task["dashboard_id"] == dash["id"]

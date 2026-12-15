"""Phase 1.5 backend tests: reports connected to generated dashboards.

Run from the repository root:
    pytest backend/tests -v
"""

import os
import tempfile

# Use an isolated SQLite database for tests (must be set before the app is imported).
_TMP_DIR = tempfile.mkdtemp(prefix="autopilot_report_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR, 'test.db')}"

import io  # noqa: E402

from fastapi.testclient import TestClient  # noqa: E402

from backend.app.database import SessionLocal, engine, init_db  # noqa: E402
from backend.app.main import app  # noqa: E402
from backend.app.models import Report  # noqa: E402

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
        "missing_values_by_column": df.isnull().sum().to_dict(),
        "duplicates": int(df.duplicated().sum()),
        "statistics": df.select_dtypes(include="number").describe().to_dict(),
    }


def _create_dashboard(client, task="Create dashboard", content=CSV_CONTENT):
    meta = _metadata(content)
    resp = client.post(
        "/api/dashboard",
        files=_csv_file(content=content),
        data={"task": task, "metadata": str(meta).replace("'", '"')},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["dashboard"]


def test_report_autocreated_with_dashboard():
    """A report is created automatically for every generated dashboard."""
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        # The dashboard response should include a linked report.
        # (Fetch it explicitly to confirm persistence.)
        listing = client.get("/api/reports").json()
        assert listing["count"] >= 1
        report = next(r for r in listing["reports"] if r["dashboard_id"] == dash["id"])
        assert report["title"]
        assert report["dataset_filename"] == "sales.csv"
        assert report["records"] == 3
        assert report["columns"] == 3
        assert report["summary"]


def test_report_detail_contains_real_findings():
    """The full report detail is built from the actual analysis results."""
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )

        resp = client.get(f"/api/reports/{report_id}")
        assert resp.status_code == 200
        report = resp.json()["report"]
        content = report["content"]

        assert content["dataset_filename"] == "sales.csv"
        assert content["records"] == 3
        assert content["columns"] == 3
        # Data quality reflects the real dataset (0 missing, 0 duplicates).
        assert content["data_quality"]["missing_values"] == 0
        assert content["data_quality"]["duplicates"] == 0
        assert content["data_quality"]["completeness"] == 100
        # Findings come from the deterministic dashboard insights (real).
        assert len(content["findings"]) >= 1
        # Key statistics computed from the real numeric column.
        assert any(s["column"] == "revenue" for s in content["key_statistics"])
        revenue_stat = next(s for s in content["key_statistics"] if s["column"] == "revenue")
        assert revenue_stat["count"] == "3"
        # Recommendations are actionable and based on results.
        assert len(content["recommendations"]) >= 1
        # Column observations derived from the real schema.
        cols = {c["column"] for c in content["column_observations"]}
        assert {"region", "revenue", "date"}.issubset(cols)


def test_report_dedup_prevented():
    """Generating a report twice for the same dashboard does not duplicate."""
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        # First explicit request returns the existing report (not regenerated).
        resp1 = client.post("/api/reports", json={"dashboard_id": dash["id"]})
        assert resp1.status_code == 200
        assert resp1.json()["regenerated"] is False
        id1 = resp1.json()["report"]["report_id"]

        # No duplicate created.
        listing = client.get("/api/reports").json()
        assert listing["count"] >= 1
        count_for_dash = sum(1 for r in listing["reports"] if r["dashboard_id"] == dash["id"])
        assert count_for_dash == 1


def test_report_regenerate_updates():
    """Explicit regenerate=true rebuilds the report in place (no duplicate)."""
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        before = client.get("/api/reports").json()
        before_id = next(
            r["report_id"] for r in before["reports"] if r["dashboard_id"] == dash["id"]
        )

        resp = client.post(
            "/api/reports", json={"dashboard_id": dash["id"], "regenerate": True}
        )
        assert resp.status_code == 200
        assert resp.json()["regenerated"] is True
        # Same report id (updated in place), no new record.
        assert resp.json()["report"]["report_id"] == before_id

        after = client.get("/api/reports").json()
        assert after["count"] == before["count"]


def test_report_linked_to_task():
    """A report is linked to the originating task via its dashboard."""
    with TestClient(app) as client:
        analyze = client.post("/api/analyze-csv", files=_csv_file(), data={"task": "Linked task"})
        task_id = analyze.json()["task_id"]

        meta = _metadata()
        dash = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "Linked dashboard", "metadata": str(meta).replace("'", '"'), "task_id": task_id},
        ).json()["dashboard"]

        listing = client.get("/api/reports").json()
        report = next(r for r in listing["reports"] if r["dashboard_id"] == dash["id"])

        detail = client.get(f"/api/reports/{report['report_id']}").json()["report"]
        assert detail["task_id"] is not None
        assert detail["task_description"] == "Linked dashboard"


def test_report_delete():
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )

        del_resp = client.delete(f"/api/reports/{report_id}")
        assert del_resp.status_code == 200
        assert del_resp.json()["deleted_id"] == report_id

        gone = client.get(f"/api/reports/{report_id}")
        assert gone.status_code == 404


def test_report_cascade_deleted_with_dashboard():
    """Deleting a dashboard removes its report (cascade)."""
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )

        client.delete(f"/api/dashboards/{dash['id']}")

        gone = client.get(f"/api/reports/{report_id}")
        assert gone.status_code == 404


def test_report_persistence_across_restart():
    """Reports survive an engine teardown + re-initialization (restart)."""
    dash = None
    with TestClient(app) as client:
        dash = _create_dashboard(client)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )

    # Simulate a backend restart.
    engine.dispose()
    init_db()

    db = SessionLocal()
    try:
        record = db.query(Report).filter(Report.report_id == report_id).first()
        assert record is not None, "report must survive backend restart"
        assert record.dashboard_id == dash["id"]
        assert record.content["records"] == 3
    finally:
        db.close()


def test_report_not_found():
    with TestClient(app) as client:
        resp = client.get("/api/reports/RPT-does-not-exist")
        assert resp.status_code == 404

        resp2 = client.post("/api/reports", json={"dashboard_id": "dash-not-real"})
        assert resp2.status_code == 404

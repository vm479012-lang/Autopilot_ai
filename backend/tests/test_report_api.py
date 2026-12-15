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
    """Real analyzer output for the given CSV content (Phase 1.6 rich metadata)."""
    from backend.app.services.csv_analyzer import analyze_csv

    return analyze_csv(io.BytesIO(content.encode("utf-8")), "sales.csv")


def _create_dashboard(client, task="Create dashboard", content=CSV_CONTENT):
    import json

    meta = _metadata(content)
    resp = client.post(
        "/api/dashboard",
        files=_csv_file(content=content),
        data={"task": task, "metadata": json.dumps(meta)},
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
        numeric_stats = content["key_statistics"]["numeric"]
        assert any(s["column"] == "revenue" for s in numeric_stats)
        revenue_stat = next(s for s in numeric_stats if s["column"] == "revenue")
        assert revenue_stat["count"] == 3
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
    import json

    with TestClient(app) as client:
        analyze = client.post("/api/analyze-csv", files=_csv_file(), data={"task": "Linked task"})
        task_id = analyze.json()["task_id"]

        meta = _metadata()
        dash = client.post(
            "/api/dashboard",
            files=_csv_file(),
            data={"task": "Linked dashboard", "metadata": json.dumps(meta), "task_id": task_id},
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


# ---------------------------------------------------------------------------
# Phase 1.6: professional report structure (A–K)
# ---------------------------------------------------------------------------

PHASE16_CSV = (
    "student_id,gender,math_score,reading_score,study_hours,date\n"
    "1,female,72,70,6,2026-01-01\n"
    "2,male,85,82,8,2026-01-02\n"
    "3,female,60,55,4,2026-01-03\n"
    "4,male,78,75,7,2026-01-04\n"
    "5,female,90,88,9,2026-01-05\n"
)


def test_report_contains_full_ak_structure():
    """The report includes all required professional sections (A–K)."""
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=PHASE16_CSV)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]

        # A. Title page
        assert content["title_page"]["brand"] == "AutoPilot AI"
        assert content["title_page"]["report_type"]
        assert content["title_page"]["dataset"]
        assert content["title_page"]["generated_at"]
        # B. Executive summary
        assert content["executive_summary"]["purpose"]
        assert content["executive_summary"]["conclusion"]
        # C. Introduction
        assert content["introduction"]["background"]
        assert content["introduction"]["problem_statement"]
        assert content["introduction"]["objectives"]
        assert content["introduction"]["scope"]
        assert content["introduction"]["questions"]
        # D. Dataset overview
        assert content["dataset_overview"]["records"] == 5
        assert content["dataset_overview"]["columns"] == 6
        assert content["dataset_overview"]["numeric_count"] == 4
        assert content["dataset_overview"]["categorical_count"] == 2  # gender + date
        # E. Methodology — only methods actually performed
        steps = [s["step"] for s in content["methodology"]["steps"]]
        assert "Data loading" in steps
        assert "Missing-value analysis" in steps
        # F. EDA
        assert content["eda"]["descriptive_statistics"]
        # G. Key statistics
        assert content["key_statistics"]["numeric"]
        # H. Findings
        assert content["findings"]
        # I. Trends
        assert content["trends"]
        # J. Data quality
        assert content["data_quality"]["completeness"] == 100
        # K. Recommendations
        assert content["recommendations"]


def test_report_grouped_comparisons_use_mean_not_sum():
    """Grouped comparisons clearly label the grouping column and use mean/median/count."""
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=PHASE16_CSV)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]

        grouped = content["key_statistics"]["grouped"]
        assert grouped, "grouped comparisons must be present"
        for g in grouped:
            assert g["group_column"] == "gender"
            assert g["metric_column"] in ("math_score", "reading_score", "study_hours")
            # Aggregations must be mean/median/count — never sum.
            assert "mean" in g["aggregations"]
            assert "median" in g["aggregations"]
            assert "count" in g["aggregations"]
            assert "sum" not in g["aggregations"]


def test_report_excludes_identifier_columns_from_analytics():
    """student_id (an identifier) must be excluded from statistics and comparisons."""
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=PHASE16_CSV)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]

        numeric_cols = [s["column"] for s in content["key_statistics"]["numeric"]]
        assert "student_id" not in numeric_cols
        assert all(c in ("math_score", "reading_score", "study_hours") for c in numeric_cols)


def test_report_trends_only_with_valid_date_column():
    """A valid date column enables time-based trends; missing dates are stated honestly."""
    # With a date column present.
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=PHASE16_CSV)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]
        assert content["dataset_overview"]["date_column"] == "date"

    # Without a date column, no time-based trends are fabricated.
    no_date_csv = "a,b,c\n1,2,3\n4,5,6\n7,8,9\n"
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=no_date_csv)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]
        assert content["dataset_overview"]["date_column"] is None
        assert any("date" in t.lower() for t in content["trends"])


def test_report_correlation_and_insights_structured():
    """Correlations are included; insights carry title/explanation/evidence."""
    with TestClient(app) as client:
        dash = _create_dashboard(client, content=PHASE16_CSV)
        listing = client.get("/api/reports").json()
        report_id = next(
            r["report_id"] for r in listing["reports"] if r["dashboard_id"] == dash["id"]
        )
        content = client.get(f"/api/reports/{report_id}").json()["report"]["content"]

        assert content["eda"]["correlation"]
        # Findings are structured with title, explanation and evidence.
        for f in content["findings"]:
            assert "title" in f
            assert "explanation" in f
            assert "evidence" in f


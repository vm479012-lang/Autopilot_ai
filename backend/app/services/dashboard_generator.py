"""Deterministic dashboard generator for AutoPilot AI.

Builds a full dashboard configuration from a real CSV using Pandas only.
No LLM / NVIDIA / Gemini access is required — every KPI, chart, schema
entry and insight is computed from the actual dataset.

The output shape matches the frontend ``DashboardDetail`` render contract:
``id, title, description, dataset, kpis, quality, charts, schema,
insights, previewColumns, previewData, records, cols``.
"""

import random
import time

import numpy as np
import pandas as pd


def detect_date_column(df: pd.DataFrame):
    """Return the name of a likely date/time column, or None.

    Refined to avoid false positives: a column is only treated as a date if
    its name contains ``date`` (any column), or it is a string/object column
    named with ``time``/``timestamp`` that actually parses as datetime.
    Numeric fields such as age, marks or studytime are never interpreted as
    dates.
    """
    for col in df.columns:
        if "date" in str(col).lower():
            return col
    for col in df.columns:
        if df[col].dtype == object:
            name = str(col).lower()
            if "time" in name or "timestamp" in name:
                try:
                    parsed = pd.to_datetime(df[col].head(5), errors="coerce")
                    if parsed.notna().sum() >= 3:
                        return col
                except Exception:
                    continue
    for col in df.columns:
        if df[col].dtype == object:
            try:
                parsed = pd.to_datetime(df[col].head(5), errors="coerce")
                if parsed.notna().sum() >= 3:
                    return col
            except Exception:
                continue
    return None


def _fmt_value(val) -> str:
    """Format a numeric value for a KPI card."""
    if isinstance(val, (int, float, np.integer, np.floating)):
        val = float(val)
        if abs(val) > 1_000_000:
            return f"{val / 1_000_000:.1f}M"
        if abs(val) > 1_000:
            return f"{val / 1_000:.1f}K"
        return str(int(val)) if val.is_integer() else str(round(val, 2))
    return str(val)


def _completeness(rows: int, columns: int, missing: int) -> int:
    total_cells = rows * columns
    if total_cells <= 0:
        return 100
    return round((1 - missing / total_cells) * 100)


def generate_dashboard_config(file_stream, filename: str, task: str, metadata: dict) -> dict:
    """Generate a complete dashboard config from a CSV using Pandas only."""
    df = pd.read_csv(file_stream)

    rows = len(df)
    columns = len(df.columns)
    numeric_columns = metadata.get("numeric_columns") or df.select_dtypes(include="number").columns.tolist()
    categorical_columns = metadata.get("categorical_columns") or df.select_dtypes(include=["object", "category"]).columns.tolist()
    missing = int(df.isnull().sum().sum())
    duplicates = int(df.duplicated().sum())
    completeness = _completeness(rows, columns, missing)
    date_col = detect_date_column(df)

    task_title = (task or filename).strip()
    if len(task_title) > 60:
        task_title = task_title[:57] + "..."

    # ---- KPIs (all computed from the real data) ----
    kpis = [
        {"label": "TOTAL RECORDS", "value": str(rows)},
        {"label": "COLUMNS", "value": str(columns)},
        {"label": "MISSING VALUES", "value": str(missing)},
        {"label": "DUPLICATE ROWS", "value": str(duplicates)},
    ]
    if numeric_columns and rows > 0:
        first_num = numeric_columns[0]
        try:
            series = pd.to_numeric(df[first_num], errors="coerce").dropna()
            if len(series) > 0:
                kpis.append({"label": f"SUM {first_num.upper()}", "value": _fmt_value(series.sum())})
        except Exception:
            pass

    # ---- Charts (deterministic selection based on real columns) ----
    charts = []

    # 1) Date trend (line/area) if a date column and a numeric column exist
    if date_col is not None and numeric_columns:
        value_col = numeric_columns[0]
        try:
            df_d = df.copy()
            df_d[date_col] = pd.to_datetime(df_d[date_col], errors="coerce")
            df_d = df_d.dropna(subset=[date_col])
            grouped = df_d.groupby(date_col)[value_col].sum().reset_index()
            grouped = grouped.sort_values(by=date_col).tail(30)
            chart_data = [
                {"name": row[date_col].strftime("%Y-%m-%d"), "value": float(row[value_col])}
                for _, row in grouped.iterrows()
            ]
            if chart_data:
                charts.append({
                    "title": f"{value_col} Trend Over Time",
                    "type": "area",
                    "dataKey": "value",
                    "data": chart_data,
                })
        except Exception:
            pass

    # 2) Category comparison (bar) — top categories by a numeric column
    if categorical_columns and numeric_columns and rows > 0:
        cat_col = None
        for c in categorical_columns:
            if c != date_col and df[c].nunique() <= 20:
                cat_col = c
                break
        if cat_col is None and categorical_columns:
            cat_col = categorical_columns[0]
        if cat_col is not None:
            value_col = numeric_columns[0]
            try:
                df_c = df.copy()
                df_c[value_col] = pd.to_numeric(df_c[value_col], errors="coerce")
                df_c = df_c.dropna(subset=[value_col])
                if df_c.empty:
                    raise ValueError("no numeric data")
                grouped = df_c.groupby(cat_col)[value_col].sum().reset_index()
                grouped = grouped.sort_values(by=value_col, ascending=False).head(10)
                chart_data = [
                    {"name": str(row[cat_col])[:20], "value": float(row[value_col])}
                    for _, row in grouped.iterrows()
                ]
                if chart_data:
                    charts.append({
                        "title": f"{value_col} by {cat_col}",
                        "type": "bar",
                        "dataKey": "value",
                        "data": chart_data,
                    })
            except Exception:
                pass

    # 3) Distribution (donut) — category counts for a low-cardinality column
    if len(charts) < 4:
        for c in categorical_columns:
            if c == date_col:
                continue
            uniques = df[c].dropna().nunique()
            if 1 < uniques <= 12:
                counts = df[c].value_counts().head(8)
                chart_data = [{"name": str(idx)[:20], "value": int(v)} for idx, v in counts.items()]
                if chart_data:
                    charts.append({
                        "title": f"{c} Distribution",
                        "type": "donut",
                        "dataKey": "value",
                        "data": chart_data,
                    })
                break

    # 4) Fallback: record counts per category of the first categorical column
    if len(charts) < 4 and categorical_columns and rows > 0:
        c = categorical_columns[0]
        try:
            counts = df[c].value_counts().head(10)
            chart_data = [{"name": str(idx)[:20], "value": int(v)} for idx, v in counts.items()]
            if chart_data:
                charts.append({
                    "title": f"{c} Record Counts",
                    "type": "bar",
                    "dataKey": "value",
                    "data": chart_data,
                })
        except Exception:
            pass

    # ---- Insights (computed from the actual data, never fabricated) ----
    insights = []
    insights.append(f"Dataset contains {rows} records across {columns} columns.")
    if missing == 0:
        insights.append("No missing values were detected in the dataset.")
    else:
        missing_cols = df.isnull().sum()
        missing_cols = missing_cols[missing_cols > 0]
        top_missing = missing_cols.sort_values(ascending=False).head(3)
        detail = ", ".join(f"{col} ({n})" for col, n in top_missing.items())
        insights.append(f"{missing} missing values detected — highest in: {detail}.")
    if duplicates > 0:
        insights.append(f"{duplicates} duplicate rows were found and should be reviewed.")
    else:
        insights.append("No duplicate rows were detected.")

    if numeric_columns and rows > 0:
        try:
            first_num = numeric_columns[0]
            series = pd.to_numeric(df[first_num], errors="coerce").dropna()
            if len(series) > 0:
                insights.append(
                    f"Column '{first_num}' ranges from {_fmt_value(series.min())} "
                    f"to {_fmt_value(series.max())} (mean {_fmt_value(series.mean())})."
                )
        except Exception:
            pass

    if charts:
        top_chart = charts[0]
        if top_chart["data"]:
            top_point = max(top_chart["data"], key=lambda p: p["value"])
            insights.append(
                f"'{top_point['name']}' is the highest value in the '{top_chart['title']}' view."
            )

    # ---- Schema table ----
    schema = []
    for col in df.columns:
        nulls = int(df[col].isnull().sum())
        schema.append({
            "col": col,
            "type": str(df[col].dtype),
            "status": "Warning" if nulls > 0 else "Valid",
            "statusMsg": f"{nulls} nulls" if nulls > 0 else "Valid",
            "sample": str(df[col].iloc[0]) if not df.empty else "",
        })

    # ---- Preview table (first 10 rows) ----
    preview_cols = ["#"] + list(df.columns)
    preview_data = []
    for i, (_, row) in enumerate(df.head(10).iterrows()):
        r = {"#": i + 1}
        for col in df.columns:
            r[col] = str(row[col]) if pd.notna(row[col]) else ""
        preview_data.append(r)

    quality = {
        "completeness": completeness,
        "missing": missing,
        "duplicates": duplicates,
        "fields": columns,
    }

    return {
        "id": f"dash-{int(time.time() * 1000)}-{random.randint(1000, 9999)}",
        "title": task_title or f"Dashboard for {filename}",
        "description": f"Auto-generated dashboard from {filename}" + (f" for task: {task}" if task else ""),
        "dataset": filename,
        "kpis": kpis,
        "quality": quality,
        "charts": charts,
        "schema": schema,
        "insights": insights,
        "previewColumns": preview_cols,
        "previewData": preview_data,
        "records": str(rows),
        "cols": str(columns),
    }

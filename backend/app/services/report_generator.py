"""Deterministic report generator for AutoPilot AI.

Builds a detailed analytical report from the real dashboard payload and the
CSV analysis metadata. No LLM / NVIDIA / Gemini access is required — every
finding, statistic, trend and recommendation is computed from the actual
dataset, never fabricated.

The output shape drives the frontend ``Reports`` detail view:
``title, dataset_filename, summary, overview, data_quality, key_statistics,
findings, trends, column_observations, recommendations, visual_summaries``.
"""

import math
import random
import time

import numpy as np


def _is_num(val) -> bool:
    return isinstance(val, (int, float, np.integer, np.floating)) and not isinstance(val, bool)


def _fmt_num(val) -> str:
    """Format a numeric value for display, tolerating None / NaN / numpy types."""
    if val is None:
        return "—"
    try:
        if isinstance(val, float) and (math.isnan(val) or math.isinf(val)):
            return "—"
    except (TypeError, ValueError):
        return "—"
    if not _is_num(val):
        return str(val)
    val = float(val)
    if abs(val) >= 1_000_000:
        return f"{val / 1_000_000:.1f}M"
    if abs(val) >= 1_000:
        return f"{val / 1_000:.1f}K"
    if val.is_integer():
        return str(int(val))
    return str(round(val, 2))


def _top_missing_columns(missing_by_column: dict, limit: int = 3):
    if not missing_by_column:
        return []
    items = [
        (col, int(n))
        for col, n in missing_by_column.items()
        if _is_num(n) and n > 0
    ]
    items.sort(key=lambda x: x[1], reverse=True)
    return items[:limit]


def generate_report_config(dashboard_config: dict, metadata: dict) -> dict:
    """Generate a complete report config from a dashboard payload + analysis metadata."""
    dashboard_config = dashboard_config or {}
    metadata = metadata or {}

    records_raw = dashboard_config.get("records", "0")
    cols_raw = dashboard_config.get("cols", "0")
    records = int(records_raw) if str(records_raw).isdigit() else 0
    cols = int(cols_raw) if str(cols_raw).isdigit() else 0

    quality = dashboard_config.get("quality", {}) or {}
    insights = dashboard_config.get("insights", []) or []
    charts = dashboard_config.get("charts", []) or []
    schema = dashboard_config.get("schema", []) or []

    dataset = dashboard_config.get("dataset") or metadata.get("filename", "dataset.csv")
    title = dashboard_config.get("title") or f"Analysis Report — {dataset}"

    numeric_columns = metadata.get("numeric_columns") or []
    categorical_columns = metadata.get("categorical_columns") or []
    stats_by_col = metadata.get("statistics", {}) or {}
    missing_by_column = metadata.get("missing_values_by_column", {}) or {}

    completeness = quality.get("completeness", 0)
    missing = quality.get("missing", 0)
    duplicates = quality.get("duplicates", 0)
    fields = quality.get("fields", cols)

    # ---- Summary ----
    if missing == 0 and duplicates == 0:
        summary = (
            f"Analysis of {dataset} ({records} records, {cols} columns) with full "
            f"data completeness ({completeness}%) and no duplicate records."
        )
    else:
        issues = []
        if missing:
            issues.append(f"{missing} missing values")
        if duplicates:
            issues.append(f"{duplicates} duplicate rows")
        summary = (
            f"Analysis of {dataset} ({records} records, {cols} columns); "
            f"data quality issues detected: {', '.join(issues)}."
        )

    # ---- Key statistics (from the real per-column describe() output) ----
    key_statistics = []
    for col in numeric_columns:
        col_stats = stats_by_col.get(col)
        if not col_stats:
            continue
        key_statistics.append({
            "column": col,
            "count": _fmt_num(col_stats.get("count")),
            "mean": _fmt_num(col_stats.get("mean")),
            "std": _fmt_num(col_stats.get("std")),
            "min": _fmt_num(col_stats.get("min")),
            "max": _fmt_num(col_stats.get("max")),
        })

    # ---- Findings (reused from the deterministic dashboard insights) ----
    findings = list(insights)
    if not findings:
        findings.append(f"Dataset contains {records} records across {cols} columns.")

    # ---- Trends & patterns (derived from the actual generated charts) ----
    trends = []
    for chart in charts:
        cdata = chart.get("data", []) or []
        if not cdata:
            continue
        ctype = chart.get("type")
        ctitle = chart.get("title", "Chart")
        if ctype in ("bar", "donut"):
            top = max(cdata, key=lambda p: p.get("value", 0) or 0)
            bottom = min(cdata, key=lambda p: p.get("value", 0) or 0)
            trends.append(
                f"'{top.get('name')}' leads the '{ctitle}' view at "
                f"{_fmt_num(top.get('value'))}, while '{bottom.get('name')}' "
                f"is lowest at {_fmt_num(bottom.get('value'))}."
            )
        elif ctype in ("line", "area"):
            first = cdata[0]
            last = cdata[-1]
            fval = first.get("value", 0) or 0
            lval = last.get("value", 0) or 0
            direction = "increased" if lval > fval else "decreased"
            trends.append(
                f"'{ctitle}' shows an overall {direction} trend, moving from "
                f"{_fmt_num(fval)} to {_fmt_num(lval)}."
            )
    if not trends:
        trends.append("No temporal or categorical trend charts were generated for this dataset.")

    # ---- Column-wise observations (from the real schema + missing-value map) ----
    column_observations = []
    for col in schema:
        col_name = col.get("col", "")
        nulls = col.get("nulls", 0)
        if not _is_num(nulls):
            nulls = int(missing_by_column.get(col_name, 0) or 0)
        nulls = int(nulls)
        if col_name in numeric_columns and stats_by_col.get(col_name):
            note = (
                f"Numeric column; mean {_fmt_num(stats_by_col[col_name].get('mean'))}, "
                f"range {_fmt_num(stats_by_col[col_name].get('min'))}–"
                f"{_fmt_num(stats_by_col[col_name].get('max'))}."
            )
        elif col_name in categorical_columns:
            uniq = metadata.get("_uniques", {}).get(col_name) if metadata.get("_uniques") else None
            note = "Categorical column." if uniq is None else f"Categorical column with {uniq} unique values."
        else:
            note = f"Column of type {col.get('type', 'unknown')}."
        column_observations.append({
            "column": col_name,
            "type": col.get("type", ""),
            "nulls": nulls,
            "sample": col.get("sample", ""),
            "status": col.get("status", "Valid"),
            "statusMsg": col.get("statusMsg", "Valid"),
            "note": note,
        })
    if not column_observations:
        for col in (numeric_columns + categorical_columns):
            nulls = int(missing_by_column.get(col, 0) or 0)
            column_observations.append({
                "column": col,
                "type": "numeric" if col in numeric_columns else "categorical",
                "nulls": nulls,
                "sample": "",
                "status": "Warning" if nulls > 0 else "Valid",
                "statusMsg": f"{nulls} nulls" if nulls > 0 else "Valid",
                "note": "See key statistics for distribution details." if col in numeric_columns else "Categorical column.",
            })

    # ---- Actionable recommendations (based only on actual results) ----
    recommendations = []
    if missing > 0:
        top_missing = _top_missing_columns(missing_by_column)
        if top_missing:
            detail = ", ".join(f"{c} ({n})" for c, n in top_missing)
            recommendations.append(
                f"Address {missing} missing values — prioritise columns: {detail}."
            )
        else:
            recommendations.append(f"Address {missing} missing values across the dataset.")
    if duplicates > 0:
        recommendations.append(
            f"Remove {duplicates} duplicate rows to ensure record-level accuracy before analysis."
        )
    if missing == 0 and duplicates == 0:
        recommendations.append("Dataset is clean; no data hygiene actions are required.")
    for ks in key_statistics:
        recommendations.append(
            f"Validate the business range for '{ks['column']}' (observed "
            f"{ks['min']}–{ks['max']}, mean {ks['mean']})."
        )
    if categorical_columns and charts:
        recommendations.append(
            "Review category distributions in the generated charts for segment-level opportunities."
        )
    if not recommendations:
        recommendations.append("No immediate actions were identified from the current analysis.")

    # ---- Visual summaries (reuse up to 2 of the dashboard's real charts) ----
    visual_summaries = []
    for chart in charts[:2]:
        if chart.get("data"):
            visual_summaries.append({
                "title": chart.get("title", "Chart"),
                "type": chart.get("type", "bar"),
                "dataKey": chart.get("dataKey", "value"),
                "data": chart.get("data", []),
            })

    return {
        "title": title,
        "dataset_filename": dataset,
        "summary": summary,
        "records": records,
        "columns": cols,
        "overview": {
            "dataset": dataset,
            "records": records,
            "columns": cols,
            "numeric_columns": numeric_columns,
            "categorical_columns": categorical_columns,
            "generated_from_task": dashboard_config.get("description", ""),
        },
        "data_quality": {
            "completeness": completeness,
            "missing_values": missing,
            "duplicates": duplicates,
            "fields": fields,
            "missing_by_column": {
                col: int(n) for col, n in missing_by_column.items()
            },
        },
        "key_statistics": key_statistics,
        "findings": findings,
        "trends": trends,
        "column_observations": column_observations,
        "recommendations": recommendations,
        "visual_summaries": visual_summaries,
    }


def new_report_id() -> str:
    """Unique report identifier (mirrors the dashboard id pattern)."""
    return f"RPT-{int(time.time() * 1000)}-{random.randint(1000, 9999)}"

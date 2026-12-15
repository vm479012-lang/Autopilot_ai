"""CSV analysis for AutoPilot AI.

Profiles a CSV dataset with Pandas only and returns a comprehensive,
JSON-serializable metadata dict. All statistics are computed from the real
dataset — nothing is fabricated.

The metadata drives both the dashboard generator and the professional report
generator (Phase 1.6), so it is intentionally rich: per-column numeric stats
(count, mean, median, std, min, max, quartiles, outliers), categorical
frequencies, correlation, grouped comparisons, distributions, scatter pairs
and a refined date-column detection.
"""

import io
import math

import numpy as np
import pandas as pd


def _clean(val):
    """Coerce numpy/NaN values to clean, JSON-serializable Python values."""
    if val is None:
        return None
    try:
        if isinstance(val, float) and (math.isnan(val) or math.isinf(val)):
            return None
    except (TypeError, ValueError):
        return None
    if hasattr(val, "item"):
        try:
            return val.item()
        except (ValueError, AttributeError):
            return None
    return val


def _f(val):
    """Coerce to a clean float or None."""
    try:
        v = float(val)
    except (TypeError, ValueError):
        return None
    if math.isnan(v) or math.isinf(v):
        return None
    return round(v, 6)


def detect_date_column(df: pd.DataFrame):
    """Return the name of a likely date/time column, or None.

    Refined to avoid false positives: a column is only treated as a date if
    its name contains ``date`` (any column), or its name contains ``time`` /
    it parses as datetime AND it is a string/object column. Numeric fields
    such as age, marks or studytime are never interpreted as dates.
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


def analyze_csv(file_stream, filename: str) -> dict:
    # Read the full content so we can compute the dataset size and allow
    # Pandas to parse from an in-memory buffer.
    content = file_stream.read()
    if isinstance(content, str):
        content = content.encode("utf-8")
    dataset_size_bytes = len(content)

    df = pd.read_csv(io.BytesIO(content))

    numeric_columns = df.select_dtypes(include=["number"]).columns.tolist()
    categorical_columns = df.select_dtypes(include=["object", "str", "category"]).columns.tolist()
    date_column = detect_date_column(df)

    # Identifier-like numeric columns (id, *_id, or mostly-unique values) are
    # excluded from analytic comparisons, correlation, scatter and distributions
    # so the report focuses on meaningful variables.
    identifier_columns = []
    analytic_numeric = []
    total_rows = len(df)
    for col in numeric_columns:
        name = str(col).lower()
        is_identifier = (
            name in ("id", "index", "record", "record_id", "row", "rows", "uid")
            or name.endswith("_id")
            or (name.endswith("id") and len(name) <= 4)
        )
        if not is_identifier and total_rows:
            # The uniqueness heuristic is only meaningful on larger datasets;
            # small samples have unique values by chance, so rely on the
            # name-pattern check alone for datasets under 30 records.
            if total_rows >= 30:
                try:
                    uniq = df[col].nunique(dropna=True)
                    # Require near-total uniqueness (>= 95%) so a variable that
                    # is merely mostly-unique is not misclassified.
                    if uniq / total_rows >= 0.95:
                        is_identifier = True
                except Exception:
                    pass
        if is_identifier:
            identifier_columns.append(str(col))
        else:
            analytic_numeric.append(str(col))

    # Missing values
    missing_values = int(df.isnull().sum().sum())
    missing_values_by_column = {
        str(col): int(df[col].isnull().sum()) for col in df.columns
    }

    # Duplicate rows
    duplicates = int(df.duplicated().sum())

    # Data types
    data_types = {str(col): str(dtype) for col, dtype in df.dtypes.items()}

    # Preview
    preview = df.head(5).replace({np.nan: None}).to_dict(orient="records")

    # ---- Numeric per-column statistics (count, mean, median, std, min, max, quartiles, outliers) ----
    # Covers analytic numeric columns only (identifier columns excluded).
    numeric_stats = {}
    for col in (analytic_numeric or numeric_columns):
        try:
            s = pd.to_numeric(df[col], errors="coerce").dropna()
            if len(s) == 0:
                continue
            q1 = float(s.quantile(0.25))
            q3 = float(s.quantile(0.75))
            iqr = q3 - q1
            lower = q1 - 1.5 * iqr
            upper = q3 + 1.5 * iqr
            outliers = int(((s < lower) | (s > upper)).sum())
            numeric_stats[str(col)] = {
                "count": int(s.count()),
                "mean": _f(s.mean()),
                "median": _f(s.median()),
                "std": _f(s.std()) if len(s) > 1 else 0.0,
                "min": _f(s.min()),
                "max": _f(s.max()),
                "q1": _f(q1),
                "q3": _f(q3),
                "outliers": outliers,
            }
        except Exception:
            continue

    # ---- Categorical per-column statistics (unique, frequency, most/least frequent) ----
    categorical_stats = {}
    for col in categorical_columns:
        try:
            s = df[col].dropna()
            if len(s) == 0:
                continue
            vc = s.value_counts()
            freq = [{"category": str(idx), "count": int(v)} for idx, v in vc.items()]
            categorical_stats[str(col)] = {
                "unique_count": int(s.nunique()),
                "frequency": freq,
                "most_frequent": str(vc.index[0]) if len(vc) else None,
                "most_frequent_count": int(vc.iloc[0]) if len(vc) else 0,
                "least_frequent": str(vc.index[-1]) if len(vc) > 1 else None,
                "least_frequent_count": int(vc.iloc[-1]) if len(vc) > 1 else 0,
            }
        except Exception:
            continue

    # ---- Correlation matrix (analytic numeric columns only, >= 2 required) ----
    correlation = {}
    if len(analytic_numeric) >= 2:
        try:
            corr = df[analytic_numeric].corr()
            for row in analytic_numeric:
                correlation[str(row)] = {}
                for col in analytic_numeric:
                    correlation[str(row)][str(col)] = _f(corr.loc[row, col])
        except Exception:
            correlation = {}

    # ---- Grouped comparisons (mean / median / count — never sum) ----
    # For each low-cardinality categorical column, compare the first analytic
    # numeric column using mean, median and count aggregations.
    grouped_comparisons = []
    if analytic_numeric and categorical_columns:
        for cat_col in categorical_columns:
            if cat_col == date_column:
                continue
            try:
                if df[cat_col].nunique(dropna=True) > 20:
                    continue  # keep only meaningful, low-cardinality groups
                num_col = analytic_numeric[0]
                grouped = df.groupby(cat_col, dropna=False)[num_col].agg(["mean", "median", "count"])
                values = []
                for idx, row in grouped.iterrows():
                    values.append({
                        "group": str(idx) if pd.notna(idx) else "(blank)",
                        "mean": _f(row["mean"]),
                        "median": _f(row["median"]),
                        "count": int(row["count"]),
                    })
                if values:
                    grouped_comparisons.append({
                        "group_column": str(cat_col),
                        "metric_column": str(num_col),
                        "aggregations": ["mean", "median", "count"],
                        "values": values,
                    })
            except Exception:
                continue

    # ---- Numeric distributions (histograms) for up to 3 analytic numeric columns ----
    numeric_distributions = []
    for col in (analytic_numeric or numeric_columns)[:3]:
        try:
            s = pd.to_numeric(df[col], errors="coerce").dropna()
            if len(s) < 2:
                continue
            bin_count = max(5, min(10, len(s) // 3))
            counts, edges = np.histogram(s, bins=bin_count)
            labels = [f"{edges[i]:.1f}–{edges[i + 1]:.1f}" for i in range(len(counts))]
            data = [{"name": labels[i], "value": int(counts[i])} for i in range(len(counts))]
            numeric_distributions.append({"column": str(col), "data": data})
        except Exception:
            continue

    # ---- Scatter pairs (up to 2 pairs of analytic numeric columns) ----
    scatter_pairs = []
    if len(analytic_numeric) >= 2:
        for i in range(min(2, len(analytic_numeric) - 1)):
            x = analytic_numeric[i]
            y = analytic_numeric[i + 1]
            try:
                sub = df[[x, y]].copy()
                sub[x] = pd.to_numeric(sub[x], errors="coerce")
                sub[y] = pd.to_numeric(sub[y], errors="coerce")
                sub = sub.dropna()
                points = [
                    {"x": float(r[x]), "y": float(r[y])}
                    for _, r in sub.head(100).iterrows()
                ]
                if points:
                    scatter_pairs.append({
                        "title": f"{x} vs {y}",
                        "x": str(x),
                        "y": str(y),
                        "points": points,
                    })
            except Exception:
                continue

    # ---- Backward-compatible descriptive statistics (count/mean/std/min/max) ----
    stats = {}
    if numeric_columns:
        desc = df[numeric_columns].describe()
        for col in numeric_columns:
            row = desc[col]  # column access is safe regardless of index type
            stats[str(col)] = {str(k): _clean(row[k]) for k in row.index}

    return {
        "filename": filename,
        "rows": len(df),
        "columns": len(df.columns),
        "column_names": [str(c) for c in df.columns],
        "data_types": data_types,
        "numeric_columns": [str(c) for c in numeric_columns],
        "categorical_columns": [str(c) for c in categorical_columns],
        "identifier_columns": identifier_columns,
        "analytic_numeric_columns": analytic_numeric,
        "date_column": date_column,
        "missing_values": missing_values,
        "missing_values_by_column": missing_values_by_column,
        "duplicates": duplicates,
        "dataset_size_bytes": dataset_size_bytes,
        "statistics": stats,
        "numeric_stats": numeric_stats,
        "categorical_stats": categorical_stats,
        "correlation": correlation,
        "grouped_comparisons": grouped_comparisons,
        "numeric_distributions": numeric_distributions,
        "scatter_pairs": scatter_pairs,
        "preview": preview,
    }

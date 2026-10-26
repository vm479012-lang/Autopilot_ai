import os
import json
import pandas as pd
import numpy as np
from google import genai
from google.genai import types
from dotenv import load_dotenv
import time

current_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(os.path.dirname(current_dir))
env_path = os.path.join(backend_dir, '.env')
load_dotenv(env_path)

def detect_date_column(df):
    for col in df.columns:
        if 'date' in col.lower() or 'time' in col.lower():
            return col
    # Fallback to checking dtypes
    for col in df.columns:
        if df[col].dtype == 'object':
            try:
                pd.to_datetime(df[col].head(5))
                return col
            except:
                pass
    return None

def generate_dashboard_config(file_stream, filename: str, task: str, metadata: dict) -> dict:
    df = pd.read_csv(file_stream)
    
    numeric_columns = metadata.get("numeric_columns", [])
    categorical_columns = metadata.get("categorical_columns", [])
    date_col = detect_date_column(df)

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key in ["YOUR_ACTUAL_KEY_HERE", "YOUR_ACTUAL_GEMINI_API_KEY_HERE"]:
        raise Exception("Gemini API key is missing or not configured in .env")

    client = genai.Client(api_key=api_key)

    prompt = f"""
User Task: {task}

Dataset Metadata:
Filename: {filename}
Total Rows: {metadata.get("rows")}
Numeric Columns: {numeric_columns}
Categorical Columns: {categorical_columns}
Date Column Detected: {date_col}

You are the Dashboard Agent. Suggest a dashboard layout to answer the user's task using the dataset.
Do not invent columns. Only use exact column names from the lists above.

Return JSON EXACTLY matching this schema:
{{
  "dashboard_title": "string",
  "dashboard_description": "string",
  "recommended_kpis": [
    {{
      "title": "string (Short Label)",
      "type": "sum|mean|count|nunique",
      "column": "string (exact column name)"
    }}
  ],
  "recommended_charts": [
    {{
      "title": "string (Chart Title)",
      "type": "bar|line|donut|area",
      "category_column": "string (X-axis or category)",
      "value_column": "string (Y-axis or value, must be numeric, can be same as category if counting)",
      "agg_type": "sum|mean|count",
      "reason": "string"
    }}
  ],
  "insights": [
    "string (insight 1)",
    "string (insight 2)"
  ]
}}
Ensure the number of recommended charts is at most 4.
"""

    max_retries = 3
    base_delay = 1
    response = None
    
    for attempt in range(max_retries):
        try:
            response = client.models.generate_content(
                model='gemini-3.8-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2
                )
            )
            break
        except Exception as e:
            err_str = str(e)
            print(f"[Dashboard Agent] Attempt {attempt + 1} failed: {err_str}")
            if "503" in err_str and attempt < max_retries - 1:
                time.sleep(base_delay * (2 ** attempt))
                continue
            if "503" in err_str:
                raise Exception("Dashboard Agent is temporarily busy. Please try again in a moment.")
            
            raise Exception(f"Failed to generate dashboard config: {err_str}")

    try:
        gemini_config = json.loads(response.text)
    except Exception as e:
        raise Exception("Failed to parse Dashboard Agent response as JSON: " + str(e))

    # Calculate KPIs with Pandas
    kpis = []
    for kpi in gemini_config.get("recommended_kpis", [])[:4]:
        col = kpi.get("column")
        k_type = kpi.get("type")
        val = 0
        if col in df.columns:
            try:
                if k_type == "sum":
                    val = df[col].sum()
                elif k_type == "mean":
                    val = df[col].mean()
                elif k_type == "count":
                    val = df[col].count()
                elif k_type == "nunique":
                    val = df[col].nunique()
            except:
                val = 0
                
            if pd.isna(val):
                val = 0
            
            # Formatting
            if isinstance(val, (int, float, np.integer, np.floating)):
                val = float(val)
                if val > 1000000:
                    val_str = f"{val/1000000:.1f}M"
                elif val > 1000:
                    val_str = f"{val/1000:.1f}K"
                else:
                    if val.is_integer():
                        val_str = str(int(val))
                    else:
                        val_str = str(round(val, 2))
            else:
                val_str = str(val)
                
            kpis.append({"label": kpi.get("title", "").upper(), "value": val_str})

    # Total records and columns as fallback if too few
    if len(kpis) < 4:
        kpis.append({"label": "TOTAL RECORDS", "value": str(metadata.get("rows"))})
        if len(kpis) < 4:
            kpis.append({"label": "COLUMNS", "value": str(metadata.get("columns"))})

    # Calculate Data Quality
    total_cells = metadata.get("rows", 1) * metadata.get("columns", 1)
    missing = metadata.get("missing_values", 0)
    completeness = round((1 - missing / total_cells) * 100) if total_cells > 0 else 100
    quality = {
        "completeness": completeness,
        "missing": missing,
        "duplicates": metadata.get("duplicates", 0),
        "fields": metadata.get("columns", 0)
    }

    # Calculate Chart Data with Pandas
    charts = []
    for chart in gemini_config.get("recommended_charts", [])[:4]:
        cat_col = chart.get("category_column")
        val_col = chart.get("value_column")
        agg = chart.get("agg_type")
        c_type = chart.get("type")
        
        if cat_col in df.columns and val_col in df.columns:
            try:
                if agg == "sum":
                    grouped = df.groupby(cat_col)[val_col].sum().reset_index()
                elif agg == "mean":
                    grouped = df.groupby(cat_col)[val_col].mean().reset_index()
                else:
                    grouped = df.groupby(cat_col)[cat_col].count().rename(val_col).reset_index()
                
                # Sort and format
                if cat_col == date_col:
                    grouped[cat_col] = pd.to_datetime(grouped[cat_col], errors='coerce')
                    grouped = grouped.dropna(subset=[cat_col]).sort_values(by=cat_col)
                    grouped[cat_col] = grouped[cat_col].dt.strftime('%Y-%m-%d')
                else:
                    grouped = grouped.sort_values(by=val_col, ascending=False).head(10)

                chart_data = []
                for _, row in grouped.iterrows():
                    val_pt = float(row[val_col]) if pd.notna(row[val_col]) else 0.0
                    chart_data.append({"name": str(row[cat_col])[:20], "value": val_pt})
                
                charts.append({
                    "title": chart.get("title", f"{val_col} by {cat_col}"),
                    "type": c_type if c_type in ['line', 'bar', 'donut', 'area'] else 'bar',
                    "dataKey": "value",
                    "data": chart_data
                })
            except Exception as e:
                # Skip invalid charts
                continue

    # Schema
    schema = []
    for col in df.columns:
        dt = str(df[col].dtype)
        nulls = int(df[col].isnull().sum())
        status = 'Warning' if nulls > 0 else 'Valid'
        msg = f"{nulls} nulls" if nulls > 0 else 'Valid'
        sample = str(df[col].iloc[0]) if not df.empty else ""
        schema.append({"col": col, "type": dt, "status": status, "statusMsg": msg, "sample": sample})

    # Preview
    preview_cols = ["#"] + list(df.columns)
    preview_data = []
    for i, row in df.head(10).iterrows():
        r = {"#": i + 1}
        for col in df.columns:
            r[col] = str(row[col]) if pd.notna(row[col]) else ""
        preview_data.append(r)

    dashboard_id = f"dash-{int(time.time())}"

    return {
        "id": dashboard_id,
        "title": gemini_config.get("dashboard_title", "Custom Generated Dashboard"),
        "description": gemini_config.get("dashboard_description", "AI Generated"),
        "dataset": filename,
        "kpis": kpis,
        "quality": quality,
        "charts": charts,
        "schema": schema,
        "insights": gemini_config.get("insights", []),
        "previewColumns": preview_cols,
        "previewData": preview_data,
        "records": str(metadata.get("rows")),
        "cols": str(metadata.get("columns"))
    }

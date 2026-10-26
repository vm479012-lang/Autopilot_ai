from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any
import json

from backend.app.services.csv_analyzer import analyze_csv
from backend.app.services.ai_planner import generate_plan
from backend.app.services.dashboard_agent import generate_dashboard_config

app = FastAPI(title="AutoPilot AI Backend")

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

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Backend is running"}

@app.post("/api/analyze-csv")
async def api_analyze_csv(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    try:
        metadata = analyze_csv(file.file, file.filename)
        return {"success": True, "metadata": metadata}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CSV analysis failed: {str(e)}")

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

@app.post("/api/dashboard")
async def api_generate_dashboard(
    file: UploadFile = File(...),
    task: str = Form(...),
    metadata: str = Form(...)
):
    try:
        meta_dict = json.loads(metadata)
        dashboard_config = generate_dashboard_config(file.file, file.filename, task, meta_dict)
        return {"success": True, "dashboard": dashboard_config}
    except Exception as e:
        err_msg = str(e)
        if "temporarily busy" in err_msg:
            raise HTTPException(status_code=503, detail=err_msg)
        raise HTTPException(status_code=500, detail=f"Dashboard Agent failed: {err_msg}")

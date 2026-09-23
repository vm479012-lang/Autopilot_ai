# AutoPilot AI — Autonomous Multi-Agent Automation Platform

AutoPilot AI is a personal AI automation platform where users enter tasks in natural language, upload datasets (CSVs), and orchestrate specialized autonomous agents (AI Planner, Data Agent, Report Agent, Email Agent).

---

## Architecture Overview

- **Frontend**: React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide React (Running on `http://localhost:3000`)
- **Backend**: Python 3.12, FastAPI, Pandas, Uvicorn (Running on `http://127.0.0.1:8000`)

---

## Project Structure

```
Autopilot_AI/
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── health.py         # GET /api/health
│   │   │   └── analyze.py        # POST /api/analyze-csv
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── csv_analyzer.py   # Pandas CSV statistical engine
│   │   ├── __init__.py
│   │   └── main.py               # FastAPI app, CORS, routes
│   ├── uploads/                  # Temporary storage for uploaded CSVs
│   ├── test_api.py               # Automated backend test suite
│   └── requirements.txt          # Python dependencies
├── sample_data/                  # Test CSV datasets for drag-and-drop testing
│   └── q3_churn_analysis.csv
├── src/                          # React + Tailwind frontend UI
│   ├── components/
│   ├── data/
│   ├── layouts/
│   ├── pages/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## How to Run the Backend (Phase 2)

1. **Install backend dependencies**:
   ```bash
   pip install -r backend/requirements.txt
   ```

2. **Start the FastAPI server**:
   ```bash
   python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

3. **Interactive API Documentation (Swagger)**:
   Open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) in your browser.

4. **Run Backend Test Suite**:
   ```bash
   python backend/test_api.py
   ```

---

## API Endpoints

### 1. Health Check
- **Endpoint**: `GET /api/health`
- **Response**:
  ```json
  {
    "status": "ok",
    "service": "AutoPilot AI Backend"
  }
  ```

### 2. Real CSV Analysis
- **Endpoint**: `POST /api/analyze-csv`
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `task` (form string): Natural language instruction
  - `file` (file): Uploaded `.csv` file
- **Validation**:
  - Rejects non-CSV extensions (HTTP 400)
  - Rejects empty 0-byte files (HTTP 400)
  - Handles malformed data and encodings
- **Response**:
  ```json
  {
    "success": true,
    "filename": "q3_churn_analysis.csv",
    "task": "Find accounts with churn risk score above 0.7",
    "rows": 8,
    "columns": 7,
    "column_names": [
      "customer_id",
      "company_name",
      "mrr",
      "weekly_active_logins",
      "support_tickets",
      "contract_end_days",
      "churn_risk_score"
    ],
    "data_types": {
      "customer_id": "object",
      "mrr": "int64",
      "churn_risk_score": "float64"
    },
    "missing_values": 0,
    "duplicate_rows": 0,
    "numeric_columns": ["mrr", "weekly_active_logins", "support_tickets", "contract_end_days", "churn_risk_score"],
    "categorical_columns": ["customer_id", "company_name"],
    "statistics": {
      "mrr": {
        "count": 8,
        "mean": 16125.0,
        "std": 8433.06,
        "min": 4900.0,
        "25%": 10450.0,
        "50%": 15450.0,
        "75%": 20600.0,
        "max": 31000.0
      }
    },
    "preview": [...]
  }
  ```

---

## How to Run the Frontend (Phase 1)

1. Start the Vite server:
   ```bash
   npm run dev
   ```
2. Open [http://localhost:3000](http://localhost:3000)

# AutoPilot AI — Autonomous Multi-Agent Automation Platform

AutoPilot AI is a personal AI automation platform where users enter tasks in natural language, upload datasets (CSVs), and orchestrate specialized autonomous agents (AI Planner, Data Agent, Dashboard Agent, Report Agent, Email Agent).

**Phase 1 (Dashboard Synchronization + SQLite Persistence) is implemented:** dashboards generated from real CSV analysis are persisted in SQLite, survive backend restarts and browser refreshes, and are fully managed through REST APIs. **Dashboard generation is deterministic — it uses real Pandas and requires no AI provider / API key.**

---

## Architecture Overview

- **Frontend**: React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide React, Recharts (running on `http://localhost:5173`)
- **Backend**: Python 3.11+, FastAPI, Pandas, SQLAlchemy, Uvicorn (running on `http://127.0.0.1:8000`)
- **Database**: SQLite (development, auto-created at `backend/data/autopilot.db`) via SQLAlchemy ORM. Override with the `DATABASE_URL` environment variable (e.g. PostgreSQL for production).

---

## Project Structure

```
Autopilot_AI/
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app, CORS, all API endpoints
│   │   ├── database.py                  # SQLAlchemy engine, session, init_db()
│   │   ├── models.py                    # Task & Dashboard ORM models
│   │   ├── schemas.py                   # Pydantic response schemas
│   │   └── services/
│   │       ├── csv_analyzer.py          # Pandas CSV profiling engine
│   │       ├── dashboard_generator.py   # Deterministic dashboard generator (Pandas only)
│   │       ├── ai_planner.py           # AI Planner (NVIDIA NIM / offline mode)
│   │       └── dashboard_agent.py      # Legacy LLM dashboard agent (unused by default)
│   ├── tests/
│   │   └── test_dashboard_api.py        # Backend test suite (pytest)
│   ├── data/
│   │   └── autopilot.db                 # SQLite database (auto-created)
│   └── requirements.txt                 # Python dependencies
├── src/                                 # React + Tailwind frontend UI
│   ├── components/
│   ├── data/
│   │   └── mockDashboards.js            # Demo dashboards (clearly distinguished)
│   ├── pages/
│   │   ├── App.jsx
│   │   ├── NewTask.jsx                  # Task composer + real agent pipeline
│   │   ├── Dashboards.jsx               # Real + demo dashboards
│   │   ├── DashboardDetail.jsx          # Stored dashboard viewer
│   │   ├── TaskHistory.jsx              # Persisted + demo tasks
│   │   ├── MainDashboard.jsx
│   │   ├── Reports.jsx
│   │   └── Settings.jsx
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── pytest.ini                           # Test configuration
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## Database Setup

The SQLite database is created automatically on backend startup — no manual setup required.

- **Default location**: `backend/data/autopilot.db`
- **Override**: set `DATABASE_URL` in `backend/.env` or the environment, e.g.:
  ```
  DATABASE_URL=sqlite:////absolute/path/to/autopilot.db
  # or for production:
  DATABASE_URL=postgresql://user:password@host:5432/autopilot
  ```
- **Tables** (created via SQLAlchemy `Base.metadata.create_all` on startup):
  - `tasks` — completed CSV analysis runs
  - `dashboards` — generated dashboards with full render payloads

---

## How to Run

### Backend

1. **Install backend dependencies** (from the repository root):
   ```bash
   pip install -r backend/requirements.txt
   ```

2. **Start the FastAPI server**:
   ```bash
   python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
   ```

3. **Interactive API documentation (Swagger)**:
   Open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Frontend

1. **Install frontend dependencies**:
   ```bash
   npm install
   ```

2. **Start the Vite dev server**:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:5173](http://localhost:5173). The Vite dev server proxies `/api` requests to the backend on port 8000.

### Run Backend Tests

```bash
pytest backend/tests -v
```

---

## API Endpoints

### Health
- **GET /api/health** — service health check
  ```json
  {"status": "ok", "message": "Backend is running"}
  ```

### CSV Analysis + Task Persistence
- **POST /api/analyze-csv** — analyze a CSV with real Pandas and persist a completed task
  - `multipart/form-data` fields: `file` (CSV), `task` (optional description)
  - Response includes `metadata` (real analysis) and `task_id` (persisted)
  - Only successfully analyzed files create a task record

### Dashboards
- **POST /api/dashboard** — generate a dashboard from a CSV (real Pandas, no AI required) and persist it
  - `multipart/form-data` fields: `file` (CSV), `task`, `metadata` (JSON), `task_id` (optional)
  - Response: `{"success": true, "dashboard": {...}}` with KPIs, charts, schema, insights, preview
- **GET /api/dashboards** — list all persisted dashboards (newest first)
- **GET /api/dashboards/{dashboard_id}** — fetch a dashboard by id (returns full stored payload)
- **DELETE /api/dashboards/{dashboard_id}** — delete a dashboard (404 if not found)

### Tasks
- **GET /api/tasks** — list persisted tasks (newest first), including their linked dashboard id

### Planning (AI Planner)
- **POST /api/plan** — generate an execution plan (requires NVIDIA NIM key when enabled; not needed for dashboards)

---

## Dashboard Generation (Deterministic)

Dashboard generation uses `backend/app/services/dashboard_generator.py`, which builds the full dashboard configuration **with Pandas only**:

- **KPIs** — computed from the actual dataset (record count, columns, missing values, duplicates, numeric sums)
- **Charts** — auto-selected from real columns (date trends, category comparisons, distributions)
- **Quality** — completeness calculated from actual missing-value and duplicate-row counts (never hardcoded)
- **Insights** — derived from computed statistics
- **Schema & preview** — from the real dataframe

No LLM, NVIDIA, or Gemini access is required for dashboard generation.

## Demo Data

The two sample dashboards in `src/data/mockDashboards.js` remain available and are clearly labeled as **Demo Dashboards** in the UI. Real dashboards generated from user CSVs appear above them in the Dashboards page.

## Known Limitations

- The AI Planner, Report Agent, and Email Agent stages in the New Task pipeline are still simulated (no AI key configured). The Data Agent (CSV analysis) and Dashboard Agent (dashboard generation + persistence) are fully real.
- `dashboard_agent.py` is retained as a legacy file but is not used by default.
- Only CSV uploads are supported (Excel/PDF/JSON support is planned for a later phase).

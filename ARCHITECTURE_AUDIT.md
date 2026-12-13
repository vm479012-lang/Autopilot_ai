# AutoPilot AI — Architecture Audit Report

**Date:** 2026-12-05
**Branch:** `arena/cc3383bc-autopilot-ai`
**Method:** Static code inspection + live runtime verification (backend booted with a throwaway venv, endpoints probed, frontend production build executed). No source code was modified.

---

## Verification Methodology (what was actually tested)

| Check | Method | Result |
|---|---|---|
| Backend boots & serves | `uvicorn backend.app.main:app` in venv | ✅ Verified |
| `GET /api/health` | `curl` | ✅ 200, returns `{"status":"ok"}` |
| `POST /api/analyze-csv` | `curl` with real CSV | ✅ 200, real Pandas stats returned |
| `POST /api/plan` | `curl` | ❌ 500 — fails without Gemini key (and uses Gemini, not NVIDIA) |
| `POST /api/dashboard` | `curl` | ❌ 500 — fails without Gemini key |
| Empty 0-byte CSV | `curl` | ❌ HTTP **500** (README claims HTTP 400 — doc mismatch) |
| Non-CSV extension | `curl` | ✅ 400 as documented |
| Frontend production build | `npm install && npm run build` | ✅ Builds clean (2175 modules) |
| CSV `"NA"` string handling | live test | ⚠️ Pandas parses literal `NA` as NaN → false missing value |

---

## A. What Is Already Working (verified)

1. **Frontend foundation (React 18 + Vite + Tailwind + Recharts)** — builds successfully; the medium-dark SaaS theme (navy/slate, purple/cyan/green/orange agent colors) is implemented in `src/index.css`, `tailwind.config.js`, and `src/App.jsx`.
2. **Sidebar navigation, header search, theme toggle, notification panel, profile menu** — all functional in `src/App.jsx` + `src/components/Sidebar.jsx`. Theme persists via `localStorage`.
3. **New Task page** (`src/pages/NewTask.jsx`) — natural-language composer, drag-and-drop CSV upload, 50MB size validation, quick-task suggestions.
4. **Real CSV analysis pipeline** — `backend/app/services/csv_analyzer.py` genuinely uses Pandas: dtypes, missing values, duplicates, descriptive stats, preview. **Verified live** — real numbers, no fabrication.
5. **`GET /api/health`** and **`POST /api/analyze-csv`** — working, verified via curl.
6. **Dashboard visualization components** — KPI grid, bar/line/donut/area charts, data-quality card, dataset preview table (searchable + paginated) in `src/components/dashboard/`.
7. **Dashboards page** — searchable card grid showing mock demo dashboards from `src/data/mockDashboards.js`.
8. **Dashboard detail page** — renders KPIs, charts, schema table, insights, preview; JSON export works.
9. **Responsive layout** — mobile slide-over sidebar, tablet/desktop breakpoints present.
10. **Vite API proxy** — `/api` → `127.0.0.1:8000` configured in `vite.config.js`.

## B. What Is Partially Implemented

1. **`POST /api/plan` (AI Planner backend)** — coded (`ai_planner.py`) but **dead until a Gemini key is set**, and it calls **Google Gemini**, not NVIDIA NIM. Not reachable by the UI (frontend never calls this endpoint).
2. **`POST /api/dashboard` (Dashboard Agent backend)** — coded (`dashboard_agent.py`) and genuinely computes KPIs/charts with Pandas, but **never called by the frontend**. Fails without Gemini key.
3. **Dashboard Agent backend** does real Pandas grouping/aggregation for charts — the *generation* logic is real; only the *layout suggestion* step is LLM-dependent.
4. **Task History page** — UI exists (`TaskHistory.jsx`) but displays **hardcoded mock tasks** only; no real history persisted.
5. **Reports page** — UI exists (`Reports.jsx`) but shows **hardcoded mock reports**; download exports Markdown from static text.
6. **Settings page** — theme controls work; the backend ping button is **non-functional**; the "Gemini integration" section is a placeholder.
7. **Search** — header search returns 4 hardcoded `dummySearchData` entries in `App.jsx`; not real search.
8. **Notifications** — 3 hardcoded mock notifications in `App.jsx`.

## C. What Is Still Simulated (must be labeled, not claimed as real)

All of the following in the current UI flow are **simulated** — mostly `setTimeout` delays with hardcoded content:

1. **AI Planner stage in New Task** — `await new Promise(r => setTimeout(r, 1500))` then a **hardcoded plan object** (`NewTask.jsx`). Never calls `/api/plan`.
2. **Report Agent stage** — `setTimeout(1200)` only. No report is generated, no data is passed.
3. **Email Agent stage** — `setTimeout(1200)` only. No email draft is produced.
4. **Dashboard generation in New Task** — **the `onDashboardGenerated` callback is declared as a prop in `NewTask.jsx` line 4 but is never invoked anywhere.** No `/api/dashboard` call is made.
5. **Home dashboard KPIs** — `MainDashboard.jsx` hardcodes "14 datasets, 4 dashboards, 5 agents, 12 reports".
6. **AI Insights on dashboards** — static text; component even labeled "Future Feature".

## D. What Is Missing

1. **Database / persistence** — no SQLAlchemy, no SQLite, no Alembic. Everything lives in React memory; a refresh loses all tasks, dashboards, reports. (Root cause of the known Dashboards sync issue — see below.)
2. **NVIDIA NIM integration** — none. The backend uses **Google Gemini**, which violates the spec ("Do not use Google Gemini"). No NVIDIA service module exists.
3. **Orchestration engine** — no workflow engine, no execution states (PENDING/PLANNING/RUNNING/...), no task/step/agent IDs, no logs endpoint, no retry/cancel.
4. **Agents 3–8** — Dashboard Agent, File Agent, Research Agent, QC Agent have **no backend implementations** (only the dashboard-config function exists, unused).
5. **Auth / security** — no registration, login, password hashing, tokens, or user workspaces.
6. **File Agent** — only `.csv` is accepted; no XLSX/XLS/PDF/TXT/JSON, no multi-sheet Excel, no RAG/ChromaDB.
7. **Report Agent** — no PDF/Excel generation, no report records, no regenerate/delete.
8. **Email Agent** — no draft generation, no recipient management, no provider integration.
9. **Workflow templates** — none.
10. **Tests** — only two ad-hoc scripts (`test_endpoints.py`, `test_planner.py`); no pytest suite, no frontend tests.
11. **Real-time execution events** — no WebSocket/SSE; pipeline progress is driven by hardcoded timers.
12. **README drift** — documents `backend/uploads/`, `sample_data/`, `routes/` structure, and 0-byte rejection that **do not exist / do not work**.

## E. Technical Weaknesses

1. **ROOT CAUSE — Dashboard sync issue (worse than described):** `NewTask.jsx` never calls `onDashboardGenerated`, and never calls `/api/dashboard`. Therefore `generatedDashboards` in `App.jsx` is **always empty** — the Dashboards page only ever shows the 2 mock dashboards. The real backend dashboard agent is orphaned. Fixing this requires wiring the real pipeline, not just state plumbing.
2. **Dead code:** `src/components/Header.jsx` and `src/components/dashboard/AIInsights.jsx` are never imported.
3. **Unused dependencies:** `framer-motion` and `tailwind-merge` are in `package.json` but **zero usage** in `src/`. `react-router-dom` is listed in the spec but not installed; navigation is custom state.
4. **Gemini model names are speculative** (`gemini-3.8-flash`, `gemini-flash-latest`) — fragile; fallback chain may silently fail.
5. **Pandas default NA parsing** — literal `NA` in a `region` column was parsed as NaN (verified live). Needs `keep_default_na`/`na_filter` handling.
6. **Duplicate `import time`** in `ai_planner.py`.
7. **No `__init__.py`** in backend package dirs — works only via namespace packages; fragile with some runners.
8. **No input-size limits server-side**; README's 0-byte rejection claim is false (returns 500).
9. **Errors leak internals** — `f"...{str(e)}"` returns raw exception text to clients (stack-trace-adjacent information exposure).
10. **`dashboard_agent.py` computes KPIs but not insights/recommendations from data** — insights come from the LLM with no verification.

## F. Security Concerns

1. **CORS `allow_origins=["*"]` with `allow_credentials=True`** — invalid/dangerous combination; any origin can make authenticated cross-origin requests once auth is added.
2. **No auth whatsoever** — any client can call all endpoints; no user isolation of files/dashboards.
3. **No file-size or content-type enforcement server-side**; extension-only check can be bypassed; uploads are never saved/validated against path traversal (future risk when file storage is added).
4. **Gemini/NVIDIA keys** — currently read via `dotenv`; must move to backend-only env handling, never frontend bundles (spec section 17).
5. **Error messages expose internal exception text** to the client.
6. **No rate limiting** on API endpoints.
7. **README documents endpoints/behaviors that don't exist** — misleading for reviewers/deployers.

## G. Recommended Improvements

1. **Replace Gemini with NVIDIA NIM** behind a single `nvidia_service.py` (OpenAI-compatible client to `https://integrate.api.nvidia.com/v1/chat/completions`), with structured-JSON output, timeout/retry/rate-limit handling, and a clearly-labeled **offline/mock mode** until the key arrives.
2. **Introduce SQLite + SQLAlchemy + Alembic** with core tables (Tasks, Dashboards, Reports, Datasets, Notifications) and persist every completed pipeline result.
3. **Build a real orchestration engine** (`orchestrator.py`): a Task run with steps, agent IDs, execution states, structured outputs shared between agents, and a `/api/tasks/{id}/logs` SSE or polling endpoint.
4. **Wire the New Task pipeline to the real backend**: Planner (`/api/plan`) → Data Agent (`/api/analyze-csv`) → Dashboard Agent (`/api/dashboard`) → Report → Email, calling `onDashboardGenerated` with the real dashboard config and persisting it.
5. **Implement the real Report Agent** (generate actual report content from analysis metadata) and a real Email Agent (draft from results, no sending).
6. **Upgrade the Data Agent**: outlier detection, correlations, group-by, data-quality scoring, and natural-language column answering via Pandas/NumPy.
7. **Clean up**: remove dead components, prune unused deps (or use them), fix the NA-parsing quirk, tighten CORS, and correct the README to match reality.

## H. Development Priority (ordered)

| Priority | Work | Why |
|---|---|---|
| **P0** | Fix dashboard sync + persistence (Phase 2) | It's the known user-visible defect; everything else depends on data surviving refresh |
| **P0** | NVIDIA NIM service module + mock mode | Unblocks every agent; aligns with the hard spec constraint |
| **P1** | Orchestration engine + real pipeline wiring | Replaces simulated stages with real execution and logs |
| **P1** | Real Report + Email agents | Removes two of the three remaining simulated stages |
| **P2** | Advanced Data Agent (outliers, correlations, QC) | Core value differentiator |
| **P2** | Dashboard Agent improvements + real-time events | Visualization quality + transparency |
| **P3** | File/document intelligence, RAG, auth | Larger scope; safe to sequence after core is solid |

## I. Estimated Complexity per Major Phase

| Phase | Scope | Complexity |
|---|---|---|
| P2 Data flow & persistence | SQLite schema, SQLAlchemy models, Alembic, dashboard sync | **Medium** (2–3 days) — schema is simple, but must touch every page's data source |
| P3 NVIDIA AI Planner | NVIDIA service, JSON plan parsing, mock mode | **Low–Medium** (1–2 days) — single-file service, OpenAI-compatible API |
| P4 Orchestration engine | Task/step state machine, dependency graph, logs, events | **Medium–High** (3–5 days) — concurrency & failure handling |
| P5 Advanced Data Agent | Outliers, correlations, group-by, QC scoring | **Medium** (2–3 days) — Pandas-heavy, well-bounded |
| P6 Dashboard Agent | KPI/chart selection from real data, filters | **Medium** (2 days) — LLM suggestion + Pandas validation |
| P7 Report Agent | PDF/Excel generation, report records | **Medium** (2–3 days) — report library + template work |
| P8 Email Agent | Draft generation + UI editing | **Low–Medium** (1–2 days) |
| P9 File/RAG | XLSX/PDF/JSON parsing, ChromaDB, citations | **High** (4–6 days) — multi-format + vector infra |
| P10 Auth & security | Registration, JWT, hashing, workspaces | **Medium–High** (3–4 days) |
| P11 Workflow templates | Template library + builder | **Medium** (2–3 days) |
| P12 Production readiness | Tests, deployment docs, CI, README | **Medium** (2–3 days) |

---

## Recommended Three Highest-Priority Improvements

### 1. Fix the dashboard data flow end-to-end and make it persistent (P0)
**Why:** The reported defect is real and confirmed at the root — the frontend's `onDashboardGenerated` callback is never invoked and `/api/dashboard` is never called, so the Dashboards page shows only mock data. Beyond the wiring, there is **zero persistence**, so even a correct pipeline would vanish on refresh. Fixing this first delivers the single most user-visible correctness win and establishes the storage pattern (SQLite/SQLAlchemy) that Phases 3–12 all build on.

### 2. Introduce the NVIDIA NIM service module with a clearly-labeled offline/mock mode (P0)
**Why:** The current backend is built on **Google Gemini**, which the spec explicitly forbids. Every AI-dependent agent (Planner, Dashboard Agent, and future Report/Email/Research agents) currently fails without a Gemini key. Building a single, well-isolated NVIDIA NIM client now (OpenAI-compatible endpoint, structured JSON output, timeout/retry/rate-limit handling, env-based key) makes the entire platform compliant and activates the whole AI layer the moment the key arrives — without rework later.

### 3. Build the orchestration engine and wire the New Task pipeline to real execution (P1)
**Why:** Three of the four pipeline stages (Planner, Report, Email) are simulated with `setTimeout`. An orchestration engine with real execution states, step IDs, shared structured outputs, and a logs endpoint replaces fake progress with genuine explainable execution — the core promise of the product ("explainable execution", "no fake agent status"). It also unblocks real-time UI updates and reliable error recovery, and is the structural foundation for every agent added later.

---

*End of audit. No code was modified. Awaiting your approval before beginning Phase 2 implementation.*

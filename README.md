# AI-Powered Sentiment Analysis Web App

**Live app:** https://archiee04.github.io/ai-sentiment-analysis-web-app/
**Live API docs:** https://ai-sentiment-api-iu6g.onrender.com/docs
*(Render free tier: the API sleeps when idle, so the first request after a pause can take ~50 seconds.)*

Full-stack app to collect customer feedback, store it in a SQL database, and analyse sentiment with Google Gemini (sentiment, confidence, emotion, explanation, key phrases, recommendation), plus a dashboard of results.

## Screenshots

| Dashboard | AI analyzer result |
|---|---|
| ![Dashboard](docs/screenshots/01-dashboard.jpg) | ![AI analyzer](docs/screenshots/04-ai-analyzer-result.jpg) |
| **Form validation** | **Feedback history** |
| ![Validation](docs/screenshots/02-form-validation.jpg) | ![History](docs/screenshots/05-feedback-history.jpg) |
| **Submitted (saved first, analysed in background)** | **Mobile** |
| ![Submitted](docs/screenshots/03-feedback-submitted.jpg) | ![Mobile](docs/screenshots/06-mobile-dashboard.jpg) |

The assignment's own example ("I really enjoyed using this application…") returns **Positive, 98%**, with an explanation, emotion, key phrases and a recommendation.

## Requirements checklist

| Assignment requirement | Where |
|---|---|
| Form (name, email, message) with validation | `frontend/src/pages/SubmitFeedback.jsx` (client) + `FeedbackCreate` (server) |
| Previously submitted records | Feedback History page, `GET /api/feedback` |
| Separate AI analysis section + clean result | AI Analyzer page, `ResultCard` |
| APIs: submit, retrieve, analyse; validation and error handling | `backend/app/routes/`, `backend/app/core/errors.py` |
| Store name, email, message, timestamp; persists across restarts | `feedback` table (`backend/app/db/models.py`) |
| Sentiment, confidence, explanation | `SentimentResult` (+ emotion, key phrases, recommendation) |
| API key on backend via environment variables | `backend/.env` (git-ignored), `SecretStr` |
| Extras: loading states, success/error messages, reusable components, JSON AI output, graceful AI failure, tests | All implemented; 17 pytest tests |

## Architecture

```mermaid
flowchart LR
    U[Browser] --> FE["React + Vite + Tailwind<br/>(Vercel)"]
    FE -- "Axios / JSON over HTTPS" --> API["FastAPI<br/>(Render / Railway)"]
    subgraph Backend
      API --> R[routes/] --> S[services/]
      S --> DB[(SQLite locally<br/>PostgreSQL in prod)]
      S -- "structured JSON output,<br/>timeout + retries" --> LLM[Gemini API]
    end
```

**Key design decision: saving feedback is separate from analysing it.**
`POST /api/feedback` saves the record as `pending` and returns `201` immediately. A FastAPI background task then calls Gemini and updates the record to `completed` or `failed`. An AI outage can never lose feedback; failed records can be retried with `POST /api/feedback/{id}/analyze`.

Backend layers:

| Folder | Responsibility |
|---|---|
| `app/routes/` | HTTP only: parse request, call service, return status code |
| `app/services/` | Business logic: feedback, LLM call + validation, stats |
| `app/schemas/` | Pydantic request/response models (validation + API contract) |
| `app/db/` | SQLAlchemy engine, sessions, table models |
| `app/core/` | Settings from environment, global error handlers |

## Tech stack

React 19 + Vite, Tailwind CSS v4, Axios, Recharts · FastAPI, Pydantic v2, SQLAlchemy 2 (async) · SQLite (dev) / PostgreSQL (prod) · Google Gemini (`google-genai`) · pytest.

> The brief suggested MongoDB Atlas; we switched to SQL (allowed by the brief) to meet the deadline. `DATABASE_URL` selects the database: no code changes between SQLite and PostgreSQL.

## Project structure

```
backend/
  app/
    main.py                 app factory, CORS, lifespan, routers
    core/config.py          env-based settings (SecretStr for the API key)
    core/errors.py          safe JSON errors (422/502/503/504/500)
    db/database.py          async engine, sessions, init, ping
    db/models.py            feedback + analyses tables (indexed)
    schemas/feedback.py     FeedbackCreate / FeedbackOut / FeedbackList
    schemas/analysis.py     SentimentResult / AnalyzeRequest / AnalysisOut
    services/sentiment_service.py   Gemini call, retries, output validation
    services/feedback_service.py    CRUD + background analysis
    services/analysis_service.py    standalone analyzer + history
    services/stats_service.py       dashboard aggregates (GROUP BY)
    routes/                 health, feedback, analyze, stats
  tests/                    pytest (fake LLM, temp SQLite)
frontend/
  src/api/                  Axios client + one function per endpoint
  src/components/           reusable UI (badges, cards, chart, alerts)
  src/pages/                Dashboard, SubmitFeedback, Analyzer, FeedbackHistory
```

## Setup

Prerequisites: Python 3.12+, Node 20+, a Gemini API key from https://aistudio.google.com/apikey.

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # then set GEMINI_API_KEY
uvicorn app.main:app --reload    # http://127.0.0.1:8000/docs
```

### Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env      # VITE_API_BASE_URL=http://localhost:8000
npm run dev                      # http://localhost:5173
```

### Environment variables (backend)

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | SQLite or PostgreSQL URL (`postgresql://...` is converted to the async driver automatically) | `sqlite+aiosqlite:///./sentiment.db` |
| `GEMINI_API_KEY` | Gemini key, backend only, never sent to the browser | (none) |
| `GEMINI_MODEL` | Model name | `gemini-3.5-flash-lite` |
| `LLM_TIMEOUT_SECONDS` | Per-attempt timeout | `20` |
| `LLM_MAX_RETRIES` | Retries on 5xx / 429 / malformed output (exponential backoff) | `2` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |

## API

| Method | Path | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/api/health` | Liveness + DB status | 200 | |
| POST | `/api/feedback` | Save feedback `{name,email,message}`; analysis runs in background | 201 + `Location` | 422 |
| GET | `/api/feedback?limit=20&skip=0` | Paginated list, newest first (`limit` ≤ 100) | 200 | 422 |
| GET | `/api/feedback/{id}` | One record incl. `analysis_status` and `analysis` | 200 | 404 |
| POST | `/api/feedback/{id}/analyze` | Retry analysis for a record | 200 | 404 |
| POST | `/api/analyze` | Analyse arbitrary text `{text}` (1–2000 chars), stored as history | 200 | 422, 502, 503, 504 |
| GET | `/api/analyses?limit=10` | Analyzer history | 200 | |
| GET | `/api/stats` | Totals, status counts, sentiment distribution, recent items | 200 | |

Errors are always JSON: `{"detail": "..."}`, and 422 adds `"errors": [{"field", "message"}]`. Internal details are logged, never returned. Interactive docs: `/docs`.

Example analysis result:
```json
{"sentiment": "Negative", "confidence": 95, "emotion": "disappointment",
 "explanation": "The customer expresses clear dissatisfaction because the delivery was late and the box arrived damaged.",
 "key_phrases": ["Delivery was late", "box was damaged", "very disappointed"],
 "recommendation": "..."}
```

## Database

Two tables (SQLAlchemy models in `app/db/models.py`), created at startup:

- `feedback`: name, email, message, `created_at` (UTC), `analysis_status` (pending/completed/failed) and the analysis columns. Indexed on `created_at` (history sorting), `analysis_status` and `sentiment` (dashboard counts).
- `analyses`: standalone analyzer history.

Stats are computed with `GROUP BY` in the database, not in Python. A production setup would use Alembic migrations instead of `create_all`.

## AI integration

- **Backend only**: the key lives in an environment variable, wrapped in `SecretStr`.
- **Structured output**: Gemini is called with `response_mime_type="application/json"` and `response_schema=SentimentResult`.
- **Never trusted blindly**: the reply is re-validated with Pydantic (allowed sentiment values, confidence 0–100, lengths). Invalid output → retry → `502`.
- **Temperature 0.2**: classification should be consistent, not creative.
- **Prompt**: rules for mixed, sarcastic, very short and ambiguous input (short/ambiguous → Neutral with low confidence). User text is wrapped in `<text>` tags and treated as data (basic prompt-injection defence).
- **Reliability**: per-attempt timeout, exponential-backoff retries for 5xx/429/malformed output, no retry on other 4xx (bad key/model).
- **Confidence is the model's self-reported estimate, not a calibrated probability.** It is not derived from token probabilities or validated against labelled data; treat it as a relative signal only.

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
17 tests: valid submission, invalid email, empty message, retrieval/404, successful analysis, invalid LLM responses (6 malformed cases), AI API failure (503, no leaked details), timeout (504), AI outage keeps feedback + retry, stats. Gemini is replaced by a fake; a temporary SQLite database is used.

## Deployment

**Backend + database (Render Blueprint).** [`render.yaml`](render.yaml) defines the FastAPI web service and a free PostgreSQL database (SQLite is not used in production because Render's disk is wiped on each deploy).
1. Render → New → Blueprint → select this repository.
2. Enter `GEMINI_API_KEY` when asked (the only secret; never committed).
3. Render builds `backend/` (`pip install -r requirements.txt`), starts `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, wires `DATABASE_URL` to the database and checks `/api/health`.

**Frontend (GitHub Pages).** The React build is static, so it is served from the `gh-pages` branch:
```powershell
cd frontend
$env:VITE_API_BASE_URL = "https://<your-service>.onrender.com"
npm run build    # vite base is './', so it works under /<repo-name>/
```
Then publish `frontend/dist` to the `gh-pages` branch (Settings → Pages → Deploy from branch `gh-pages`). Vercel also works: root directory `frontend`, env `VITE_API_BASE_URL`.

CORS: the backend's `CORS_ORIGINS` must include the frontend origin (`https://archiee04.github.io`). Note: Render's free tier sleeps after ~15 minutes idle, so the first request after a pause takes up to a minute.

## Security notes and limitations

Implemented: environment-based secrets, backend-only API key, input validation and length limits, strict CORS allowlist, safe error messages, LLM timeouts and output validation.
Not implemented (would be needed for production): authentication (anyone can read feedback, which contains emails), rate limiting, a durable job queue instead of in-process background tasks (a restart mid-analysis leaves a record `pending`, recoverable via the retry endpoint), database migrations.

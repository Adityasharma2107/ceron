# Ceron

Ceron is a security-operations MVP for tracking assets, analysing untrusted text, recording vulnerabilities, and managing remediation work.

## Current capabilities

- Deterministic prompt-injection and PII analysis with persisted results
- Asset inventory and vulnerability lifecycle tracking
- Risk posture that combines detector results with unresolved vulnerability exposure
- Scan planning for tracked assets (plans only; no network scan execution)
- Remediation recommendations, owned work items, resolution evidence, and activity history
- Operational dashboard and safe runtime-readiness status

## Important boundaries

This repository is not ready for public exposure yet. Authentication and RBAC are not implemented, scan plans do not execute network tools, and the analysis engine is deterministic rather than Gemini/RAG-backed.

## Run with Docker

Docker Desktop is the quickest way to start a complete local stack:

```bash
docker compose up --build
```

This starts PostgreSQL, applies Alembic migrations before the API serves traffic, then starts the frontend.

- App: http://localhost:3000
- API: http://localhost:8000
- API readiness: http://localhost:8000/healthz

Stop services with `docker compose down`. Add `-v` only when you intentionally want to remove local PostgreSQL data.

## Run for development

### Backend

Use Python 3.13 or later.

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
uvicorn main:app --reload
```

Set `DATABASE_URL` in `backend/.env` for your local PostgreSQL instance.

### Frontend

Use Node.js 22 or later.

```bash
cd frontend
npm ci
copy .env.local.example .env.local
npm run dev
```

The default frontend API address is `http://localhost:8000`.

## Verification

```bash
cd backend
.venv\Scripts\python -m pytest -q

cd ..\frontend
npm run lint
npm run build
```

GitHub Actions runs the backend tests, frontend lint, and production build for every push and pull request.

## Technology

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy, Alembic
- Database: PostgreSQL

## Roadmap

The next major milestones are authentication/RBAC, controlled scanner execution with automated finding ingestion, production secrets/monitoring/backups, and optional Gemini/RAG integration.

# JobHub AI — AI-assisted job search, resumes and ATS feedback

[![CI](https://github.com/Darshangoswami07/Job-Portal/actions/workflows/ci.yml/badge.svg)](https://github.com/Darshangoswami07/Job-Portal/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/tests-586%20passed-brightgreen)
![Coverage](https://img.shields.io/badge/coverage-30.81%25%20vitest%20%7C%2053.3%25%20jest-yellow)
![Stack](https://img.shields.io/badge/stack-MERN%20%7C%20React%2019%20%7C%20Express%204-blue)
![License](https://img.shields.io/badge/license-MIT-yellow)

> A MERN job portal that combines real multi-source job ingestion with deterministic ATS resume analysis, an AI-assisted resume builder, mock interviews, salary data and a social career feed.

---

## 🌐 Live demo

- **Frontend (Vercel):** https://job-portal-kappa-nine.vercel.app
- **Backend API (Render):** https://job-portal-backend-o9lb.onrender.com
- **API docs (Swagger UI):** https://job-portal-backend-o9lb.onrender.com/api-docs (local: http://localhost:8000/api-docs)

---

## 📸 Screenshots

> Placeholders — replace with your own captures before publishing.

| Home | Jobs | Login | Dashboard |
|---|---|---|---|
| ![Home](https://github.com/user-attachments/assets/3586949d-2e1e-4c0e-8392-f2d1bcac76a5) | ![Jobs](https://github.com/user-attachments/assets/b8469e51-b0b0-4f30-877e-e4eb1b03cb3c) | ![Login](https://github.com/user-attachments/assets/bbeec10f-16c0-49f3-ba5d-9b61b724adfd) | ![Dashboard](https://github.com/user-attachments/assets/4caac4b1-0f71-4ef7-9cb5-78088999f6bd) |

---

## ✨ Features by role

### Job seeker
- Job search with keyword, location, company, salary, experience, remote-type and job-type filters, facets and pagination (`backend/routes/job.route.js`, `backend/services/jobs/search.js`).
- Grouped results: one vacancy per `JobGroup` with all its sources and safe external Apply links (`backend/models_new/JobGroup.js`, `backend/controllers/job.controller.js`).
- Apply to jobs, save/bookmark jobs, profile with experience/education/projects/skills (`backend/routes/application.route.js`, `backend/routes/savedJob.route.js`, `backend/routes/user.route.js`).
- ATS resume checker: PDF/DOCX/DOC/TXT upload → parsed sections, 10 weighted sub-scores, grammar/spelling/formatting/keyword analysis, JD match and improvement suggestions (`backend/controllers_new/resumeCheckController.js`, `backend/services/aiService.js`).
- AI-assisted resume builder, cover letter generator, mock interviews, career roadmaps, salary explorer, interview question bank, blogs/guides/help centre (`frontend/src/pages/Careers/`, `backend/routes_new/`).
- Social feed with posts, reactions, comments, connections and hashtags; real-time chat over Socket.IO (`backend/routes_new/social.routes.js`, `backend/socket/index.js`).

### Recruiter
- Post / update / delete jobs behind `requireRole("recruiter")` (`backend/routes/job.route.js:45-47`).
- Manage applicants and application status (`backend/routes/application.route.js`).
- Company pages and aggregated company profiles (`backend/routes/company.route.js`, `backend/routes_new/companyAggregator.routes.js`).
- Chat with applicants and receive in-app notifications (`backend/routes_new/chat.routes.js`, `notification.routes.js`).

### Admin
- Manage job sources, job groups, sync runs, source health and apply-link verification (`backend/routes_new/adminJobSource.routes.js`, `adminJobGroup.routes.js`).
- Admin audit log, recommendation metrics and analytics (`backend/routes_new/adminAudit.routes.js`, `adminReco.routes.js`, `analytics.routes.js`).
- Social moderation and reports (`backend/routes_new/social.routes.js`, `frontend/src/components/social/AdminSocialModeration.jsx`).
- Promote a user with `npm run set-admin` (`backend/scripts/set-admin.js`).

---

## 🧩 Tech stack

| Layer | Versions / libraries (from `package.json`) |
|---|---|
| Frontend | React 19.2.0, Vite 7.2.4, Redux Toolkit 2.11.2 + redux-persist 6.0.0, React Router 7.13.0, Tailwind CSS 4.1.18, Radix UI 1.4.3, Framer Motion 12.38.0, TipTap 3.28.0, Recharts 3.9.2, Axios 1.13.5, jsPDF 4.2.1, html2canvas 1.4.1, docx 9.7.1, DOMPurify 3.4.12, socket.io-client 4.8.3 |
| Backend | Node >=20, Express 4.22.1, Mongoose 9.1.2, MongoDB driver 6.12.0, JWT 9.0.3, bcryptjs 3.0.3, Passport 0.7.0 (+ Google/GitHub strategies), Multer 2.0.2, Cloudinary 2.9.0, pdf-parse 2.4.5, mammoth 1.12.0, express-rate-limit 8.6.0, Socket.IO 4.8.3, swagger-jsdoc 6.x, swagger-ui-express |
| Tests | Vitest 2.1.9 + `@vitest/coverage-v8`, Jest 30 + Supertest 7, mongodb-memory-server 10.1.4 |
| Tooling | ESLint 9.39.1 (frontend), Nodemon 3.1.14, GitHub Actions CI |

> Validation is a small dependency-free middleware (`backend/middlewares/validate.js`) plus controller-level checks and `parseSearchParams()` — **not** Zod. Scheduling uses a local 5-field cron matcher (`backend/services/jobs/cron.js`) — **not** node-cron.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Browser[React SPA<br/>Vercel] -->|REST / Bearer + httpOnly cookie| API[Express app<br/>backend/app.js<br/>Render]
    Browser <-->|Socket.IO| API
    API --> DB[(MongoDB<br/>jobs, jobgroups,<br/>users, resumes, analyses)]
    Worker[Background worker<br/>backend/worker.js] -->|60s tick, per-source cron| Sources[Job sources<br/>ATS boards + aggregators]
    Sources -->|safeRequest + throttle + dedupe| DB
    API --> ATS[Deterministic ATS<br/>services/aiService.js]
    ATS --> DB
    API -.->|optional, off by default| LLM[OpenAI-compatible LLM<br/>Groq / OpenAI]
    LLM -.->|70/30 blend, fallback| API
    Docs[Swagger UI<br/>/api-docs] --- API
```

---

## 📂 Folder structure

```text
JobHub AI/
├── backend/
│   ├── app.js                 # Express app (used by index.js and by API tests)
│   ├── index.js               # DB connect, HTTP listener, bootstraps
│   ├── worker.js              # Dedicated sync worker
│   ├── config/                # database, passport, cloudinary, runtimeUrls
│   ├── controllers/           # Core route handlers
│   ├── controllers_new/       # Career/AI/social/admin route handlers
│   ├── middlewares/           # Auth, role, validation, upload
│   ├── models/ models_new/    # Mongoose schemas
│   ├── routes/ routes_new/    # Express routers mounted in app.js
│   ├── services/              # ATS, analytics, chat, source adapters
│   │   ├── jobs/              # Ingestion, dedupe, matching, scheduler, search
│   │   └── sources/           # Greenhouse, Lever, Ashby, Workable, Adzuna, ...
│   ├── docs/                  # Swagger definition + runtime path discovery
│   ├── scripts/ seed/         # Ops scripts and seed content
│   ├── tests/api/             # Jest + Supertest HTTP tests
│   ├── test/                  # Shared Vitest in-memory Mongo helpers
│   ├── vitest.config.js jest.config.cjs
│   └── .env.example
├── frontend/
│   ├── src/components/ pages/ hooks/ store/ api/ utils/
│   ├── vercel.json            # SPA rewrite
│   └── .env.example
├── .github/workflows/ci.yml
├── scripts/                   # Standalone Groq CLI helpers
└── README.md
```

---

## ⚙️ Local setup

```bash
git clone https://github.com/Darshangoswami07/Job-Portal.git
cd Job-Portal

# Backend
cd backend
npm ci
cp .env.example .env        # fill in values; never commit .env
npm start                   # http://localhost:8000  (docs: /api-docs)

# Frontend (in another shell)
cd frontend
npm ci
cp .env.example .env        # VITE_API_URL=http://localhost:8000
npm run dev                 # http://localhost:5173
```

Optional local job sync: `npm run worker` from `backend/` (enable sources first with `npm run setup:aggregators` / `setup:greenhouse` / `setup:ats`). Sample jobs for local development only: `npm run seed:dev`.

### Environment variables

Names only (see `backend/.env.example` and `frontend/.env.example` for the full list):
`MONGO_URI`, `PORT`, `NODE_ENV`, `SECRET_KEY`/`JWT_SECRET`, `SESSION_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `CLOUD_NAME`/`API_KEY`/`API_SECRET`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`, `ADZUNA_APP_ID`/`ADZUNA_APP_KEY`, `RAPIDAPI_KEY`, `JOOBLE_API_KEY`, `USAJOBS_API_KEY`/`USAJOBS_USER_AGENT`, `AI_RECOMMENDATIONS_ENABLED`/`AI_PROVIDER`/`AI_MODEL`/`AI_API_KEY`, `RUN_SYNC_WORKER`, `VITE_API_URL`.

---

## 📡 API documentation

Swagger UI is served at **`/api-docs`**; the raw OpenAPI 3.0.3 JSON is at **`/api-docs.json`**.
Paths are discovered at runtime from the Express router (`backend/docs/openapi.js`), so newly mounted routes appear automatically. The spec includes auth notes (cookie + Bearer + role guards), request/response examples for the main endpoints and standard 400/401/403/404/500 error responses.

---

## ✅ Tests and CI

```bash
cd backend
npm test              # Vitest suite + Jest/Supertest API suite
npm run test:api      # only the 25 HTTP-level tests
npm run test:coverage # both suites with coverage reports
```

Real result from the latest run:
- **Vitest:** 60 files, **561 tests passed** (25.62s).
- **Jest + Supertest:** 4 suites, **25 tests passed** (~17–26s).
- Coverage: Vitest 30.81% statements / 75.82% branches / 67.79% functions; Jest API coverage 53.3% statements / 56.7% lines.

Tests use one shared `mongodb-memory-server` instance per runner (`backend/test/globalSetup.js`, `backend/tests/api/globalSetup.cjs`) with a random database name per file.

CI (`.github/workflows/ci.yml`) runs on every push and pull request: `npm ci` + tests for the backend, `npm ci` + lint (non-blocking while pre-existing lint errors are cleaned up) + production build for the frontend. The frontend currently has **no test script** — its existing setup is unchanged.

---

## 📊 Metrics (measured, not estimated)

```bash
cd backend
npm run metrics:counts     # jobs, active jobs, job groups, users, resume analyses from MONGO_URI
npm run metrics:endpoints  # OpenAPI paths / operations discovered from app.js
npm run metrics:latency    # 20 requests; set BASE_URL=... to measure a deployed API
```

Equivalent `mongosh` queries against the same database:

```js
db.jobs.countDocuments({})
db.jobs.countDocuments({ isActive: { $ne: false }, status: { $nin: ["expired", "filled", "removed", "error"] } })
db.jobgroups.countDocuments({})
db.jobgroups.countDocuments({ status: "active" })
db.users.countDocuments({})
db.resumeanalyses.countDocuments({})
```

---

## 🚀 Deployment

- **Frontend — Vercel:** root directory `frontend`, build command `npm run build`, output `dist`. `frontend/vercel.json` rewrites all routes to `index.html` for client-side routing.
- **Backend — Render:** root directory `backend`, build `npm install`, start `npm start`. Set the variables from `backend/.env.example` in the Render dashboard.
- **Worker — Render background worker:** start command `npm run worker`. Do **not** also set `RUN_SYNC_WORKER=true` on the web service. Job sources are stored in MongoDB and are disabled until enabled by an admin.
- This repository contains **no Dockerfile, render.yaml or Procfile**; the checked-in `.github/workflows/aws.yml` is an unfilled AWS ECS template and is not used.

---

## 🧠 Challenges solved (from the code)

1. **Real data instead of fabricated listings.** Boot-time sample seeding was removed with an explicit comment (`backend/index.js`); local-only seeding lives in `backend/scripts/seed-dev-jobs.js`. External jobs flow through adapters → normalise → dedupe → `JobGroup` (`backend/services/jobs/`).
2. **One vacancy, many sources.** `JobGroup` denormalises the best source into a single search card while retaining every source's apply link (`backend/models_new/JobGroup.js`, `backend/controllers/job.controller.js`).
3. **Safe, polite ingestion.** A shared SSRF-safe HTTP client, per-host sliding-window throttling and per-source `rateLimitPerMin` protect upstream APIs (`backend/services/sources/httpClient.js`, `aggregatorSources.js`). A Mongo advisory lock prevents overlapping syncs (`backend/services/jobs/sourceLock.js`).
4. **Explainable ATS scoring.** A 40-point base plus section/formatting/keyword/quantification bonuses and nine weighted sub-scores, with clamped bounds, keeps results deterministic and reviewable (`backend/services/aiService.js:204-302`).
5. **AI that cannot break search.** The optional LLM provider is off by default, receives only a PII-free profile summary, is time-limited and concurrency-capped, and falls back to the deterministic score on any failure (`backend/services/jobs/aiProvider.js`, `aiMatcher.js`).
6. **Auth that works in browser and scripts.** httpOnly cookie + Bearer fallback, role guards, OAuth callbacks, and route-scoped rate limits (`backend/controllers/user.controller.js`, `middlewares/isAuthenticated.js`, `requireRole.js`, `routes/user.route.js`).
7. **Docs that do not drift.** Swagger paths are generated from the live Express router instead of a hand-maintained list (`backend/docs/openapi.js`).

---

## 👤 Author

**Darshan Goswami** — Software Engineer • Full Stack Developer • AI/ML Engineer
- LinkedIn: https://www.linkedin.com/in/darshan-goswami-b09137222/
- GitHub: https://github.com/Darshangoswami07
- Portfolio: https://silver-bienenstitch-7d8c59.netlify.app

## 🤝 Contribution

Contributions are welcome. Fork the repo, create a branch, add tests for behaviour changes and open a PR — CI will run on it.

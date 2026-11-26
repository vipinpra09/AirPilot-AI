# AirPilot AI

**Tagline:** *"Understand Your Air. Protect Your Tomorrow."*

AirPilot AI is a full-stack environmental intelligence platform that combines real-world air quality observations (OpenAQ v3), atmospheric forecasts and meteorological data (Open-Meteo), official **Indian CPCB National Air Quality Index (NAQI)** methodology, and **Google Gemini** (`@google/genai`) to transform complex environmental data into explainable, personalized everyday decisions.

---

## Core Capabilities

1. **Live Air Quality Dashboard & Details** — Official Indian CPCB AQI sub-index calculations, pollutant cards (PM2.5, PM10, NO₂, SO₂, CO, O₃), meteorological dispersion context (temperature, humidity, wind speed/direction), 48-hour forecasts, historical trends, geolocation, and strict separation of measured stations vs. modeled fallback data.
2. **Interactive Pollution Map** — Leaflet + OpenStreetMap visualization distinguishing selected regional AQI, measured OpenAQ stations, and unverified community reports.
3. **AI Daily Routine Planner** — Morning, Afternoon, Evening, Night, Indoor, Outdoor, and Sustainable recommendations with structured explanations (`whatToDo`, `whyRecommended`, `expectedBenefit`, `benefitDomain`).
4. **Indoor Air Quality Advisor** — Ventilation timing, HEPA filtration, cooking exhaust, and dust reduction guidance with explicit non-sensor estimation disclaimers.
5. **Ask AirPilot AI Chatbot** — Context-aware conversational assistant with persisted history, suggested prompts, safe Markdown rendering, prompt-injection safeguards, and deterministic fallback.
6. **Family Profiles** — Household sensitivity and equipment preferences without storing medical diagnoses.
7. **Green Commute Assistant** — Transparent CO₂e comparisons (`kg CO₂e/pkm`) paired with inhaled pollution exposure warnings (never recommends walking/cycling when AQI > 200).
8. **Environmental Impact Tracker** — Weekly/monthly progress separating personal exposure protection from environmental emission reductions.
9. **Community Pollution Intelligence** — Neighborhood observation reporting with anonymous posting, MIME + magic-byte validated image uploads, and AI pattern summaries.
10. **Instant Open-Access Workspaces** — No login or signup walls; browser-local UUID workspaces (`X-Client-Id`) provide immediate access across all modules, backed by optional server-side PostgreSQL/Storage or a built-in in-memory fallback store.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide React, React Router v7, TanStack Query v5, Recharts, Leaflet & React-Leaflet, React Hook Form + Zod v4, Framer Motion, React Markdown.
- **Backend:** Node.js, Express.js, Zod v4 validation, Helmet, strict CORS allowlist, Express Rate Limit, Multer v2, structured JSON logging.
- **Persistence:** Optional server-side PostgreSQL + Storage (via `@supabase/supabase-js` on the backend only) with automatic in-memory workspace fallback when database credentials are omitted.
- **AI:** Google Gemini via official `@google/genai` SDK with strict JSON schema output + Zod validation + deterministic Layer 2 fallback.
- **Testing:** Vitest, Supertest, React Testing Library.

---

## Three-Layer AI Intelligence Architecture

1. **Layer 1 — Environmental Data Engine:** Fetches & normalizes OpenAQ v3 ground measurements and Open-Meteo AQ/Weather series with TTL caching and inflight request deduplication.
2. **Layer 2 — Deterministic Decision Engine:** Computes official Indian CPCB NAQI sub-indices, enforces 3-pollutant sufficiency rules, evaluates data freshness, calculates transport CO₂e savings, and provides rule-based safety recommendations.
3. **Layer 3 — Generative AI Engine:** Uses Google Gemini (`process.env.GEMINI_MODEL`) solely for natural language synthesis and structured personalization—never delegating authoritative calculations or inventing data.

---

## Screenshots

*(Add production UI screenshots under `docs/screenshots/` after deploying your Vercel frontend and Render backend.)*

- Dashboard Hero & CPCB Pollutant Grid
- Interactive OpenStreetMap Pollution Map
- Ask AirPilot AI Assistant & Daily Routine Planner
- Green Commute Trade-off Matrix & Impact Tracker

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ (tested on Node v26.13.1)
- A Google Gemini API key (`GEMINI_API_KEY`) — optional for local dev (falls back to deterministic Layer 2 guidance)
- Optional: PostgreSQL / Supabase project (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) for persistent multi-session storage (falls back to built-in in-memory store if omitted)
- Optional: OpenAQ v3 API key (`OPENAQ_API_KEY`)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Optional Database Migrations (PostgreSQL / Supabase)
If configuring persistent Supabase PostgreSQL & Storage on the backend, run the SQL migrations in order inside your SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies_and_storage.sql`

### 4. Configure Environment Variables
Copy `.env.example` values into `backend/.env` and `frontend/.env`:
- **Backend (`backend/.env`):** `PORT`, `CORS_ORIGIN`, `GEMINI_API_KEY`, `GEMINI_MODEL`, optional `SUPABASE_URL`, optional `SUPABASE_SERVICE_ROLE_KEY`, `OPENAQ_API_KEY`
- **Frontend (`frontend/.env`):** `VITE_API_BASE_URL`, `VITE_APP_NAME`

> Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env`.

### 5. Run Development Servers
```bash
# Terminal 1 — Backend (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:frontend
```

---

## Testing

```bash
# Run all backend + frontend unit & integration tests
npm test

# Run dependency vulnerability audit
npm run audit:deps
```

---

## Deployment

- **Frontend (Vercel):** Set root directory to `frontend`, build command `npm run build`, output directory `dist`, and configure `VITE_API_BASE_URL` / `VITE_APP_NAME`. Uses `frontend/vercel.json` for SPA rewrites and security headers.
- **Backend (Render):** Deploy using `backend/render.yaml` (`rootDir: backend`, `healthCheckPath: /api/v1/health`) and configure secret environment variables (`GEMINI_API_KEY`, `CORS_ORIGIN`, and optional `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`).

---

## Documentation Index

- [Architecture Overview](docs/architecture.md)
- [REST API Documentation](docs/api-documentation.md)
- [Database Design & Persistence](docs/database-design.md)
- [AI Prompt Engineering](docs/ai-prompt-design.md)
- [Security Audit](docs/security-audit.md)
- [Testing Report](docs/testing-report.md)
- [AI Code Quality Self-Audit](docs/ai-code-quality-audit.md)

---

## Known Limitations

- OpenAQ v3 requires an API key (`OPENAQ_API_KEY`); when omitted or when no station exists within 25 km, AirPilot AI transparently falls back to Open-Meteo CAMS modeled air quality data.
- Indoor air quality advice is estimated from outdoor conditions and household equipment; no indoor IoT sensor integration is included.
- Transport emission factors represent conservative passenger averages (`0.171 kg CO₂e/pkm` petrol car baseline) rather than vehicle-specific tailpipe telemetry.
- Open-access mode scopes workspace profiles, chat threads, and actions via browser-local `X-Client-Id` UUIDs rather than authenticated accounts; clearing browser storage resets the local workspace pointer.

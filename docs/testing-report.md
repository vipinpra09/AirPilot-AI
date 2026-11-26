# AirPilot AI — Testing Report

## 1. Test Frameworks Used

- **Backend Unit & Integration:** Vitest + Supertest (`backend/tests/`)
- **Frontend Component & Unit:** Vitest + React Testing Library + `@testing-library/user-event` (`frontend/tests/`)

## 2. Executed Test Coverage

### Backend (`npm --prefix backend test` — 7 files, 25/25 tests passed)
- `tests/unit/cpcbAqi.test.js` (6 tests):
  - CPCB PM2.5 breakpoint boundary verification (0, 30, 60, 90, 120, 250, 380, >380 cap).
  - Null/missing/negative reading handling without fabricating values.
  - CPCB 3-pollutant sufficiency + mandatory PM2.5/PM10 enforcement.
  - Dominant pollutant max sub-index selection.
  - Category classification & data freshness (`fresh`, `aging`, `stale`, `unavailable`).
- `tests/unit/emissions.test.js` (3 tests):
  - CO₂e calculation accuracy (`calculateCommuteEmissions`).
  - Guardrail blocking walking/cycling recommendations when AQI > 200.
  - Safe active travel recommendations when AQI is Good.
- `tests/unit/decisionEngine.test.js` (3 tests):
  - Household vulnerability adjustments (children/older adults).
  - Non-sensor indoor guidance disclaimer verification.
  - Deterministic fallback daily plan completeness & domain labeling.
- `tests/unit/sanitize.test.js` (2 tests):
  - HTML/control-character sanitization & prompt-injection filtering.
- `tests/unit/geminiService.test.js` (3 tests):
  - Strict Zod schema rejection of malformed JSON.
  - Deterministic fallback for daily plan, AQI explainer, and chatbot when Gemini is unconfigured.
- `tests/integration/api.test.js` (6 tests):
  - `/api/v1/health` secret-free status payload.
  - Coordinate range validation (`400 VALIDATION_ERROR`).
  - Open-access workspace scoping via `X-Client-Id` across `/profile`, `/actions`, and `/impact/summary`.
  - Open-access community report creation and listing (`POST/GET /api/v1/community/reports`).
  - Open-Meteo `fallback_modeled` CPCB AQI calculation and source preservation.
  - Unknown route `404 NOT_FOUND` envelope.
- `tests/integration/authOwnership.test.js` (2 tests):
  - Impact separation between `personal_exposure` and `environmental_emissions`.
  - JPEG/PNG magic-byte signature verification rejecting spoofed scripts.

### Frontend (`npm --prefix frontend test` — 4 files, 5/5 tests passed)
- `tests/aqiUtils.test.js` (1 test): CPCB visual color/category mapping.
- `tests/DashboardPage.test.jsx` (1 test): Renders CPCB AQI hero, pollutant grid (`N/A` for missing O₃), data-source badges, and weather strip.
- `tests/AppRouting.test.jsx` (2 tests): Open-access landing page CTAs without login/signup gates and `X-Client-Id` UUID generation.
- `tests/GreenCommutePage.test.jsx` (1 test): Displays exposure risk trade-offs and transparent CO₂e savings.

## 3. Production Build & Dependency Checks

- `npm --prefix frontend run build`: Vite production bundle succeeds (`2803` modules transformed) with route-level code splitting and separated `vendor`, `query`, `charts`, `maps`, and `motion` chunks.
- `npm --prefix backend audit --omit=dev`: 0 vulnerabilities.
- `npm --prefix frontend audit --omit=dev`: 0 vulnerabilities.

## 4. Honest Testing Limitations

- **Live External APIs & Gemini Round-Trips:** Integration tests mock `fetch` and omit live `GEMINI_API_KEY` / `SUPABASE_URL` network calls so tests remain deterministic in offline/CI environments, exercising the backend's in-memory fallback store.
- **Playwright Browser E2E:** Not executed in this workspace; UI tests rely on Vitest + React Testing Library in jsdom.

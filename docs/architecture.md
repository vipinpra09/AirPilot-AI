# AirPilot AI — System Architecture

## 1. High-Level Topology

```
[React + Vite SPA (Vercel)]
        │  HTTPS + X-Client-Id (Browser Workspace UUID)
        ▼
[Express.js REST API /api/v1 (Render)]
   ├── Layer 1: Environmental Data Engine (OpenAQ v3, Open-Meteo AQ/Weather/Geocoding)
   ├── Layer 2: Deterministic Decision Engine (CPCB NAQI, Freshness, Safety Rules, Emissions)
   ├── Layer 3: Generative AI Engine (@google/genai Structured JSON + Zod Validation)
   └── Repositories (Backend-scoped PostgreSQL/Storage OR automatic in-memory fallback)
        │
        ├──► [Optional PostgreSQL + Storage (Backend-only)]
        ├──► [Google Gemini API]
        └──► [OpenAQ v3 & Open-Meteo APIs]
```

## 2. Three-Layer AI Intelligence Pattern

1. **Layer 1 — Environmental Data Engine (`airQualityService.js`, `weatherService.js`, `geocodingService.js`)**
   - Normalizes heterogeneous units (e.g., Open-Meteo CO µg/m³ → CPCB mg/m³; OpenAQ ppm/ppb → µg/m³).
   - Preserves source provenance (`measured` vs. `fallback_modeled` vs. `modeled_forecast`) and never merges them silently.
   - Uses an in-memory TTL cache + inflight deduplication (`MemoryCache`) to eliminate redundant external calls.

2. **Layer 2 — Deterministic Decision Engine (`cpcbAqi.js`, `emissions.js`, `decisionEngine.js`)**
   - Implements Indian CPCB NAQI linear interpolation and enforces the 3-pollutant + particulate sufficiency rule.
   - Evaluates reading freshness (`fresh`, `aging`, `stale`, `unavailable`).
   - Adjusts outdoor safety thresholds for vulnerable household profiles (children, older adults, outdoor workers).
   - Computes transport CO₂e savings and blocks unsafe active-commute recommendations when AQI > 200.

3. **Layer 3 — Generative AI Engine (`geminiService.js` + `services/prompts/*`)**
   - Wraps `@google/genai` with `responseMimeType: 'application/json'`, `responseSchema`, timeout race (`GEMINI_TIMEOUT_MS`), single transient retry, and Zod schema validation.
   - Automatically degrades to Layer 2 deterministic output when Gemini is unconfigured, timed out, or fails validation.

## 3. Open-Access Workspace Scoping & Persistence

- **Zero Login Friction:** All dashboard views, AI tools, planners, and trackers are directly accessible without registration or authentication flows.
- **Workspace Isolation (`clientContext.js` + `apiClient.js`):** The frontend generates and persists a UUID in `localStorage` (`airpilot_client_id`) and sends it via `X-Client-Id`. The backend validates UUID format and isolates profiles, family members, conversations, daily plans, actions, and owned community reports by `req.clientId`.
- **Dual Persistence Strategy:** Repositories write to PostgreSQL when `SUPABASE_URL` + server credentials are configured, or fall back seamlessly to `memoryStore.js` for zero-config local execution and testing.

## 4. Frontend Architecture

- **Route Code Splitting:** All 14 pages are lazy-loaded via `React.lazy` and `Suspense`.
- **State Management:** TanStack Query manages all server state with caching; `LocationContext` manages geolocation and city selection.
- **Security:** `react-markdown` (without raw HTML plugins) safely renders AI output; no API secrets or database keys exist in `VITE_*` variables.

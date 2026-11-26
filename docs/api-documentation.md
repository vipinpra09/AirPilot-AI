# AirPilot AI — REST API Documentation

Base Path: `/api/v1`  
Workspace Header: `X-Client-Id: <uuid>` (optional; defaults to a shared demo workspace UUID `00000000-0000-4000-8000-000000000001` when omitted)  
Response Envelope:
- Success: `{ "success": true, "data": { ... }, "meta": { ... } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

---

## Health

### `GET /api/v1/health`
Returns service uptime and integration readiness flags (without exposing secret values).

## Environmental Data

### `GET /api/v1/air-quality/current?lat=<num>&lon=<num>&locationName=<str>`
Returns normalized primary CPCB NAQI snapshot, individual pollutants, sub-indices, data sufficiency status, freshness metadata, and nearby OpenAQ stations.

### `GET /api/v1/air-quality/forecast?lat=<num>&lon=<num>&hours=48`
Returns hourly CPCB AQI and pollutant forecast points from Open-Meteo CAMS.

### `GET /api/v1/air-quality/history?lat=<num>&lon=<num>&days=3`
Returns past 1–7 days hourly air quality reanalysis series.

### `GET /api/v1/weather/current?lat=<num>&lon=<num>`
Returns temperature, humidity, wind speed, wind cardinal direction, and dispersion hint.

### `GET /api/v1/weather/forecast?lat=<num>&lon=<num>&hours=24`
Returns hourly meteorological forecast.

### `GET /api/v1/locations/search?q=<query>`
Debounced location search via Open-Meteo Geocoding with OpenStreetMap Nominatim fallback.

## Generative AI & Decision Endpoints

### `POST /api/v1/ai/chat` *(AI Rate Limited)*
Body: `{ conversationId?, message, lat, lon, locationName? }`  
Persists user message and structured AI response (or deterministic fallback) in `conversations` & `messages` scoped to `X-Client-Id`.

### `GET /api/v1/ai/conversations`
Lists chat threads for the active `X-Client-Id` workspace.

### `GET /api/v1/ai/conversations/:id/messages`
Fetches conversation history scoped to `X-Client-Id`.

### `DELETE /api/v1/ai/conversations/:id`
Deletes conversation and cascading messages scoped to `X-Client-Id`.

### `POST /api/v1/ai/daily-plan`
Body: `{ lat, lon, locationName?, forceRegenerate? }`  
Generates personalized daily schedule recommendations (Morning, Afternoon, Evening, Night, Indoor, Outdoor, Sustainable).

### `POST /api/v1/ai/explain-aqi`
Body: `{ lat, lon, locationName? }`  
Returns plain-language AQI explanation and data limitations.

### `POST /api/v1/ai/indoor-guidance`
Body: `{ lat, lon, locationName? }`  
Returns indoor ventilation & filtration guidance with explicit non-sensor disclaimer.

### `POST /api/v1/ai/commute-advice`
Body: `{ lat, lon, locationName?, distanceKm }`  
Returns deterministic emission & exposure comparison plus AI summary.

## Profile, Recommendations, Impact & Community

- `GET /api/v1/profile` — Fetches household profile and family members for the active `X-Client-Id` workspace.
- `PUT /api/v1/profile` — Updates household profile preferences.
- `POST /api/v1/family-members` — Creates a household member profile.
- `DELETE /api/v1/family-members/:id` — Removes a family member scoped to `X-Client-Id`.
- `GET /api/v1/recommendations/today` — Retrieves today's saved plan or deterministic plan.
- `POST /api/v1/actions` — Logs a commute or personal exposure action.
- `GET /api/v1/actions` — Paginated action history (`?page=1&limit=20`).
- `GET /api/v1/impact/summary` — Weekly/monthly CO₂e avoided, exposure counts, daily series, and milestones.
- `GET /api/v1/community/reports` — Paginated published community feed + AI summary (never exposes internal `user_id` workspace identifiers).
- `POST /api/v1/community/reports` *(Multipart/Form-Data, Upload Rate Limited)* — Submits community report with optional JPEG/PNG/WebP image (max 5 MB, magic-byte verified).
- `DELETE /api/v1/community/reports/:id` — Deletes a report scoped to the submitting `X-Client-Id` workspace.

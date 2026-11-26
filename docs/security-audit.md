# AirPilot AI — Security Audit Report

## 1. Security Controls Implemented

| Control Area | Implementation | Location |
|---|---|---|
| HTTP Security Headers | `helmet()` with `x-powered-by` disabled and Vercel security headers (`nosniff`, `DENY` framing) | `backend/src/app.js`, `frontend/vercel.json` |
| CORS Policy | Strict origin allowlist from `CORS_ORIGIN` with trailing-slash normalization and explicit `allowedHeaders: ['Content-Type', 'X-Client-Id']`; rejects unlisted browser origins with HTTP 403 | `backend/src/app.js`, `backend/src/config/env.js` |
| Rate Limiting | General API limiter (120 req/min), AI limiter (20 req/min), Community upload limiter (15 req/10 min) | `backend/src/middleware/rateLimiter.js` |
| Input Validation | Zod v4 schemas on query params, route UUIDs, JSON bodies, and multipart fields; body size capped at `256kb`; UUID validation on `X-Client-Id` | `backend/src/validators/*`, `backend/src/middleware/validate.js`, `backend/src/middleware/clientContext.js` |
| Open-Access Workspace Isolation | No user authentication or passwords stored; browser-generated UUID (`X-Client-Id`) isolates household profiles, chat threads, actions, and owned community reports | `backend/src/middleware/clientContext.js`, `frontend/src/lib/apiClient.js`, `backend/src/repositories/*` |
| Database Hardening | RLS enabled on all PostgreSQL tables without permissive direct client write policies; backend exclusively accesses DB via server-only credentials (`SUPABASE_SERVICE_ROLE_KEY`) | `supabase/migrations/002_rls_policies_and_storage.sql`, `backend/src/config/supabase.js` |
| Secret Protection | `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` restricted strictly to backend; structured logger recursively redacts tokens/keys | `backend/src/config/logger.js`, `.env.example` |
| File Upload Security | `multer@2.x` in-memory buffer capped at 5 MB, MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), and binary magic-byte header verification (`verifyImageMagicBytes`) | `backend/src/routes/communityRoutes.js`, `backend/src/services/communityService.js` |
| XSS & Markdown Safety | `react-markdown` + `remark-gfm` without raw HTML rendering; `sanitizePlainText` strips angle brackets & control characters | `frontend/src/components/common/SafeMarkdown.jsx`, `backend/src/utils/sanitize.js` |
| Prompt Injection Defense | `sanitizeForPrompt` neutralizes directive-override patterns & role tags; user input isolated from `systemInstruction`; outputs validated against Zod schemas | `backend/src/utils/sanitize.js`, `backend/src/services/geminiService.js` |
| Error Sanitization | Production errors return generic safe messages (`errorHandler.js`) without leaking stack traces or SQL internals | `backend/src/middleware/errorHandler.js` |
| Dependency Auditing | Upgraded `multer` (1.x -> 2.x) and `zod` (<4.6.6 -> ^4.6.7); removed frontend auth SDK (`@supabase/supabase-js`) | `backend/package.json`, `frontend/package.json` |

## 2. Issues Found & Remediated During Audit

1. **`multer@1.4.5-lts.2` Security Warnings:** Upgraded to `multer@^2.0.0` in `backend/package.json`.
2. **`zod < 4.6.6` Memory Exhaustion Advisory (`GHSA-mrhx-c7xc-m3w5`):** Upgraded to `zod@^4.6.7` in both `backend` and `frontend` (`@hookform/resolvers@^5.0.0`), eliminating production dependency advisories.
3. **CORS Origin Trailing Slash Mismatch:** Normalized `CORS_ORIGIN` entries to strip trailing slashes safely without loosening allowlist enforcement.
4. **Static Analysis Scan:** Verified zero occurrences of `dangerouslySetInnerHTML`, `eval(`, `new Function`, `VITE_GEMINI`, or `VITE_SUPABASE` across `frontend/src` and `backend/src`.

## 3. Remaining Security Considerations (Open-Access Trade-offs)

- **Unauthenticated Workspace Identifier (`X-Client-Id`):** Because authentication was intentionally removed per product specification, `X-Client-Id` is a soft workspace isolation key rather than a cryptographic identity proof. Any party who obtains another workspace's UUID could query that workspace's non-sensitive household preferences; therefore, users are advised not to store sensitive PII or medical diagnoses.
- **Rate Limiter Store:** `express-rate-limit` currently uses the default in-memory store; if scaled horizontally across multiple Render instances, swap to a shared Redis store.
- **Community Report Moderation:** `moderation_status` defaults to `'published'` for usability; high-volume public deployments should integrate automated content moderation or review workflows.

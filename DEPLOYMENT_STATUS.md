# FieldOps deployment status — 2026-12-03

- Supabase project: `FieldOps Fellowship` / `ehypewwtkzuqlfkryenc` / The RogerLee Group / `us-east-1`.
- Database migration `fieldops_initial_secure_schema`: applied successfully.
- SQL verification: 2 public tables, 4 policies, RLS enabled on both. Security advisor returned zero findings at time checked.
- 8 repository static/unit checks: PASS (`node --test tests/*.test.mjs`). **These do not establish runtime RLS enforcement with live user sessions.**
- Frontend `npm install`: could not complete due to package-registry timeout in the execution runtime. Full build not yet verified.
- Vercel project creation was attempted and rejected with HTTP 403 (connected identity lacks create permission); no project or deployment created.
- Missing: GitHub repository, approved Vercel account/deploy access, Supabase publishable key configured locally, OpenWeather server-side API key, test user accounts, role isolation tests, public URL.
- Never share OAuth tokens, service-role keys, OpenWeather key, or test-account passwords in GitHub.

## Next browser steps
1. In GitHub create an empty private or public repo named `fieldops-fellowship` under your user account (do not initialize with README). Use native Ubuntu Codex/Entire workflow for commits as needed.
2. In Vercel ensure you're connected to the account/team authorized to create projects and import that repo. The existing ChatGPT Vercel connection currently returns 403 for project creation.
3. Obtain a free-tier OpenWeather current-weather API key and add it to Vercel as `OPENWEATHER_API_KEY` (server-side only).
4. Add VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY in Vercel, never a service-role key.
5. Run `npm install`, `npm test`, `npm run build` locally and test the deployed login, weather and direct API role isolation with 2 users + admin.

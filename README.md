# FieldOps — secure maintenance operations desk

**Just Ventures AI Fellowship • December 2026 full-stack/client-readiness challenge**

FieldOps is a self-contained demo app for facilities-management teams. Staff log maintenance requests; admins review all requests and update their status. Users can only read their own tickets. Live outdoor-weather conditions support maintenance planning.

**Status (2026-12-03): Dedicated Supabase project ACTIVE_HEALTHY; schema deployed and independently checked. Frontend dependencies/build, live test accounts, weather API key, GitHub repository, and public deployment still required.** No live URL or demo accounts are included because they have not yet been created.

## Challenge requirement map

| Requirement | Implementation | Evidence to collect before submission |
|---|---|---|
| Database | Supabase Postgres `profiles` and `requests` | Table rows persist after refresh |
| Sign-in | Supabase email/password auth | Two distinct users can sign in |
| Roles | `profiles.role`; RLS policy restricts user vs admin | User B cannot read User A's data via REST nor UI |
| External keyed API | Vercel `/api/weather` calls OpenWeather's keyed current-weather endpoint | Live conditions (not mock) load for a city |
| Deployed | Vite React frontend + Vercel serverless API + Supabase | Working public URL and successful POST/GET |
| Safe data | No secrets in source, private server API key, RLS, test-only records | DevTools review, negative access tests, secret scan |

## Architecture

- **React + Vite** — responsive web UI, real sign-in and CRUD.
- **Supabase Auth** — maintains sessions. Self-signups always get the regular `user` role; users cannot promote themselves.
- **Postgres + RLS** — user access restricted by `owner_id = auth.uid()`, admin access by an internal `SECURITY DEFINER` role-check function. Only admins can change ticket statuses. A trigger prevents owner changes.
- **Vercel serverless function** — `/api/weather` validates the user's auth token via Supabase, then calls **OpenWeather Current Weather API** with the secret key kept server-side.

**Never** put `OPENWEATHER_API_KEY`, a Supabase `service_role` key, a database password, or test-account passwords in public GitHub, `VITE_` variables, browser storage examples, or screenshots.

## Setup

### 1. Dedicated Supabase project — COMPLETE

Project **FieldOps Fellowship** under **The RogerLee Group**, reference `ehypewwtkzuqlfkryenc`, region `us-east-1`: `https://supabase.com/dashboard/project/ehypewwtkzuqlfkryenc`. The initial database migration was applied successfully through Supabase, with both tables, four RLS policies and RLS enabled verified by SQL, and no findings from the security advisor. **Do not reapply** the migration casually or modify any other project. Configure **Authentication → URL configuration** after the Vercel domain is known.

### 2. Get an OpenWeather API key

Create a key for the **Current Weather API** (`api.openweathermap.org/data/2.5/weather`). Do not subscribe to a paid tier without reviewing costs. API keys can take time to activate; test them directly before the final submission.

### 3. Local development

Requires **Node.js 20+**.

```bash
npm install
cp .env.example .env.local
# edit .env.local locally with the new Supabase project URL and publishable key
npm run dev
```

`npm run dev` serves the frontend. **Vite alone does not run the serverless weather endpoint**. To test the `/api/weather` endpoint locally, use Vercel CLI's local dev command after linking a new Vercel project, or validate it in a Vercel preview deployment.

The browser uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The server function needs `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `OPENWEATHER_API_KEY`.

### 4. Deploy with Vercel

Push this repo to a *new GitHub repository* and import it as a separate Vercel **Vite** project. Set these variables for **Production** and **Preview**, then redeploy:

- `VITE_SUPABASE_URL` — Supabase project URL (browser-visible)
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key (browser-visible)
- `SUPABASE_URL` — same Supabase URL (server-side)
- `SUPABASE_PUBLISHABLE_KEY` — same publishable key (server-side)
- `OPENWEATHER_API_KEY` — API secret (**server-side only**, no `VITE_` prefix)

Run `npm run build` before deployment. Vercel's `/api/weather` Node function is deployed alongside the frontend.

### 5. Demo users

Sign up two accounts with **test-only** email addresses and strong passwords. Both default to `user`. After signup, use Supabase Dashboard → Authentication → Users to find the intended **admin UUID**. In the SQL Editor, promote exactly that one account:

```sql
update public.profiles set role = 'admin'
where id = 'THE-EXACT-ADMIN-UUID';
```

Sign out and back in as admin (or refresh the dashboard). Do not use user-editable metadata to assign the admin role. Keep credentials in a private approved submission form, not GitHub.

### 6. Tests and evidence

```bash
npm run test
npm run check
npm run build
```

`npm run test` contains **static contract checks** for the SQL policy definitions plus unit tests for weather risk classification. It is **not a replacement for live database RLS tests**.

**Required live isolation test before presenting**:

1. Create **User A** and **User B**; create one request as A.
2. Sign in as B. B must see zero A records. In B's browser console, use the authenticated Supabase client and try `.from('requests').select('*').eq('id', '<A-record-id>')`; the result must return no A rows.
3. Try a direct B-token REST `GET /rest/v1/requests?id=eq.<A-record-id>` and attempt an `UPDATE` against A's record. Both must be denied or return no affected rows.
4. Try inserting a request with `owner_id` set to A's UUID from B's token; it must fail RLS. Try using `status: 'Resolved'` in a new request; it must fail.
5. Sign in as the admin. Admin must see A's and B's requests and be able to update status. A regular user must not be able to update status.
6. Verify OpenWeather works when authenticated, returns HTTP 401 without a token, and never sends the weather API key to the browser.
7. Verify the app loads in a signed-out browser, refreshes without losing data, and has no customer personal information or API secrets in the repository.

Take evidence screenshots with **synthetic demo requests only**. Do not publish sensitive token strings, test passwords, or session identifiers.

## Presentation guide (Dec 8)

1. **Problem (20 sec):** scattered maintenance requests lead to missed issues and slow response.
2. **Solution (30 sec):** user signs in, submits a request, sees status; admin sees all and updates.
3. **Security (45 sec):** show `requests` RLS policies and prove user B cannot see user A's data even with the REST API.
4. **External API (20 sec):** show weather panel live and explain server-only API key.
5. **Demo/test readiness (30 sec):** show live URL, test accounts and deployment architecture.

## Scope note

FieldOps is a **provisional business-domain selection** based on the announcement. Confirm that facilities management / operations belongs to the Skill Passport's allowed domains. If it does not, the same secure request-management app can be adapted to an approved domain without weakening the permission model.

## Unfinished checklist

- [ ] Confirm Passport domain eligibility
- [x] New Supabase project created and schema applied (RLS enabled; security advisor no findings)
- [ ] New GitHub repository created and code pushed
- [ ] New Vercel project connected and environment variables configured
- [ ] OpenWeather API key supplied privately to Vercel
- [ ] Two test accounts created; admin account promoted through SQL editor
- [ ] Live RLS isolation/privilege tests passed
- [ ] Live URL, GitHub link and credentials submitted through approved private channel

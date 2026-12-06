# Sentinel — SEIRD Outbreak Simulator (static web app)

A rebuild of the original Django app as a static, client-rendered React app
backed by [Supabase](https://supabase.com) instead of a Django server. No
server to run or pay for — the whole thing deploys to a free static host.

**Stack**
- **Frontend:** React + Vite + Tailwind, deployed as static files (Vercel /
  Netlify / Cloudflare Pages free tier).
- **Backend:** Supabase free tier — Postgres database, authentication, and
  Row Level Security policies do the job Django's views/permissions used to
  do. The SEIRD math itself runs in the browser (`src/lib/engine.js`), so
  there's no compute server at all.
- **Cost:** $0 at the traffic levels a free-tier project realistically
  handles (Supabase free: 500MB DB, 50k monthly active users; Vercel/Netlify
  free: generous static bandwidth). You will hit real limits only if this
  gets genuinely popular, at which point both providers have paid tiers.

## 1. Create the Supabase project (free)

1. Go to [supabase.com](https://supabase.com) → New project (free tier).
2. Once it's up, open **SQL Editor** → New query, paste the entire contents
   of [`supabase/schema.sql`](./supabase/schema.sql), and run it. This
   creates every table, the security policies, and two helper functions
   (auto-create-profile-on-signup, and safe key redemption).
3. In **Project Settings → API**, copy the **Project URL** and the
   **anon public key** — you'll need both next.
4. In **Authentication → Providers**, email/password is on by default.
   Optionally turn off "Confirm email" under **Authentication → Settings**
   while testing, so signups don't need an inbox.
5. After you sign up through the app once (see below), make yourself an
   admin by running this in the SQL editor, with your real email:
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

## 2. Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL + anon key
npm run dev
```

Open the printed localhost URL. Sign up, run a simulation, and check the
Supabase **Table Editor** to see the row land in `simulation_runs`.

## 3. Deploy for free

### Option A — Vercel (recommended, `vercel.json` already included)
1. Push this folder to a GitHub repo.
2. [vercel.com](https://vercel.com) → New Project → import the repo.
3. Framework preset: Vite. Build command `npm run build`, output `dist`
   (Vercel usually detects this automatically).
4. Add environment variables `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` in the Vercel project settings, then deploy.

### Option B — Netlify (`public/_redirects` already included)
1. Push to GitHub, then [netlify.com](https://netlify.com) → Add new site →
   Import an existing project.
2. Build command `npm run build`, publish directory `dist`.
3. Add the same two env vars under Site settings → Environment variables.

### Option C — Cloudflare Pages
Same idea: build command `npm run build`, output directory `dist`, add the
two env vars. Cloudflare Pages needs an SPA fallback rule too — add a
`public/_redirects` file (already present) or a `functions/[[path]].js`
passthrough if you prefer Cloudflare's native routing.

Any of these three gives you a public HTTPS URL with a free TLS cert and no
server to maintain.

## What changed from the Django version, and why it's still secure

- **Auth** moved from Django's session auth to Supabase Auth (same idea:
  hashed passwords, secure cookies/JWTs, email confirmation optional).
- **Authorization** moved from Django's `@login_required` decorators to
  Postgres **Row Level Security** policies in `schema.sql` — every table
  is locked down so a user can only ever read/write their own rows, and
  only `profiles.is_admin = true` accounts can read everything. This is
  enforced by the database itself, not by the frontend, so it holds even
  if someone bypasses the UI and calls the API directly.
- **Product-key redemption** is the one place the old app needed care: a
  user must be able to check *a* key without being able to browse *all*
  keys. That's done with a `security definer` Postgres function
  (`redeem_product_key`) that only ever touches the single row matching
  the code the user typed, inside a transaction — mirroring what the
  Django view did in Python, just moved into the database.
- **The SEIRD engine** (`src/lib/engine.js`) is a line-for-line port of
  the original `engine.py` — same equations, same RK4/Euler steppers,
  same weather/crowding/vaccination terms — just running client-side in
  JS/`Math` instead of server-side in Python/NumPy.
- **Support inbox / admin console** replace Django's staff-only views with
  an `is_admin` flag on `profiles`, checked by both RLS policies (so the
  data itself is protected) and the frontend's `RequireAdmin` route guard
  (so non-admins don't even see the admin UI).
- **Payments** stay exactly what they were: a manual/mock mobile-money
  form. Nothing here processes real payments — an admin still confirms a
  payment out-of-band and issues a key. If you later want real mobile
  money, that requires a paid processor integration and is out of scope
  for a $0 stack.

## Project layout

```
src/
  lib/engine.js         SEIRD math (ported from engine.py)
  lib/AuthContext.jsx   Supabase session + profile (paid/admin) state
  supabaseClient.js     Supabase client init
  components/           Navbar, route guards, chart, auth card
  pages/                One file per route
supabase/schema.sql     Full DB schema + RLS policies + functions
```

# Dean's List Council website

React + Vite frontend backed by Supabase. Replaces the Django app in the repository root,
except for parking, the exchange program, the course catalog and the reading group, which
were left out on purpose.

```
src/
  pages/            public pages (home, members, dean's list, events, check-in, apply, contact, resources)
  pages/portal/     member portal (applications, dean's lists, student search, events, members, settings)
  lib/              Supabase client, auth, formatting, Excel import/export
  lib/deanList/     spreadsheet parser shared by the portal upload and the seed script
  data/             static content: academic calendar, student guides, about text, FAQ
supabase/
  migrations/       database schema, row-level security and functions
  functions/        manage-members edge function (creates and removes accounts)
  tests/            policy tests that run the migration in an in-memory Postgres
scripts/            seed-dean-lists.ts imports the archived dean's list spreadsheets
seed/dean-lists/    archived spreadsheets (git-ignored: they contain student records)
```

## Who can do what

Enforced in the database (`supabase/migrations`), mirrored in the interface:

| | Public | Council member | Officer (president, VP, secretary) | President |
|---|---|---|---|---|
| Read dean's list names, events, threads | ✓ | ✓ | ✓ | ✓ |
| Apply, ask a question, register and check in to events | ✓ | ✓ | ✓ | ✓ |
| Read applications, attendance, student rankings | | ✓ | ✓ | ✓ |
| Create and manage events, reply to threads | | ✓ | ✓ | ✓ |
| Upload or delete dean's lists, delete applications, pause questions | | | ✓ | ✓ |
| Merged dean's list, approve accounts, change roles, remove accounts | | | | ✓ |

Anyone can request a member account at `/signup`. The account can sign in but has no access
beyond the public site until the president approves it on the portal's Members page (or declines
it, which deletes it). Administrators (`profiles.is_admin`) can do everything. GPAs from the
dean's list are never sent to the public and appear in student search for administrators only.

## Setting up Supabase

1. Create a project at supabase.com.
2. Run the files in `supabase/migrations` in order in the SQL editor, or `supabase db push` with the CLI.
3. Under Authentication → Sign In / Providers → Email, turn off **Allow new users to sign up** and
   **Confirm email**. Account requests go through the `manage-members` edge function instead, so
   nobody can create an account with other settings through Supabase's own sign-up endpoint.
4. Deploy the edge function: `supabase functions deploy manage-members`.
5. Create the first administrator: request an account on the site at `/signup`, then run:
   ```sql
   update public.profiles
   set is_admin = true, is_member = true, role = 'PRESIDENT', approved_at = now()
   where username = 'yourname';
   ```
   Members sign in with just their username. Supabase Auth needs an email, so the app uses
   `username@members.dlc-cba.invalid`. `.invalid` is a reserved domain that can never receive
   mail, so nobody can be sent a password reset link for a council account. Keep it that way:
   don't switch it to a real domain unless the council owns it for good.
6. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.

## Running locally

```bash
npm install
npm run dev
```

```bash
npm run test:db
```

runs the migration in PGlite and checks every policy and function as anonymous, member,
officer, president and admin users.

## Importing the old dean's lists

The 19 spreadsheets from the Django site are in `seed/dean-lists/`. Check them first, then import
with the service role key (Project settings → API; keep it out of `.env.local` and out of git):

```bash
node scripts/seed-dean-lists.ts --dry-run
```

```bash
SUPABASE_URL=https://your-project.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-dean-lists.ts
```

Terms already in the database are skipped, so it is safe to run again.

## Deploying with GitHub Actions

`.github/workflows/frontend.yml` (in the repository root) runs on every pull request that touches
`frontend/`: type-check, lint, the database policy tests and a production build. On pushes to `main`
it also applies new migrations and the edge function to Supabase, then publishes the site to
GitHub Pages.

One-time setup in the GitHub repository:

1. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → **Variables**:
   - `VITE_SUPABASE_URL`: `https://lngcjmbashkfxrxtpeav.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: the publishable key
   - `SUPABASE_PROJECT_REF`: `lngcjmbashkfxrxtpeav`
3. Settings → Secrets and variables → Actions → **Secrets**:
   - `SUPABASE_ACCESS_TOKEN`: a personal access token from supabase.com/dashboard/account/tokens

The workflow builds for whatever address GitHub Pages reports: `https://hadihaith.github.io/DLCwebsite/`
until a custom domain is set, the domain root afterwards. Fixed pages (`/members`, `/deans-list`…)
are copied into their own folders so they return 200; other paths fall back to `404.html`.

### Custom domain: www.dlccba.app behind Cloudflare

`.app` domains only work over HTTPS (browsers enforce it), which Cloudflare's proxy provides.

1. **Verify the domain on GitHub** so nobody else can point it at their Pages site:
   github.com/settings/pages → Add a domain → `dlccba.app`, then add the `TXT` record it shows
   in Cloudflare DNS and click Verify.
2. **Point DNS at GitHub Pages** in Cloudflare → DNS → Records, all **Proxied** (orange cloud):
   | Type | Name | Content |
   |---|---|---|
   | CNAME | `www` | `hadihaith.github.io` |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
3. **Set the custom domain** in the repository: Settings → Pages → Custom domain → `www.dlccba.app`.
   GitHub then redirects `dlccba.app` to `www.dlccba.app`. A "DNS check unsuccessful" warning is
   expected while Cloudflare proxies the records.
4. **Cloudflare SSL/TLS:** set the mode to **Full** and turn on **Always Use HTTPS** (Edge
   Certificates). Do not use Flexible: it loops redirects with GitHub Pages. Once GitHub shows
   "Enforce HTTPS" as available for the domain, tick it and switch Cloudflare to **Full (strict)**.
   If GitHub never issues its certificate, set the records to DNS only (grey cloud) until it does,
   then turn the proxy back on.
5. **Rebuild:** Actions → Frontend → Run workflow, so the site is built for the domain root.
6. **Supabase:** Authentication → URL Configuration → Site URL → `https://www.dlccba.app`.

New database changes go in a new file in `supabase/migrations/` (never edit one that has been
applied); the workflow applies it on the next push to `main`.

Other static hosts work too: `vercel.json` and `public/_redirects` (Netlify, Cloudflare Pages)
send every path to `index.html`. Set the two `VITE_` variables and build with `npm run build`.

## Yearly upkeep

- Semester member lists save themselves near the end of each fall and spring semester. The end
  dates (10 January and 30 May) are in `public.semester_at` in
  `supabase/migrations/20261127000400_member_snapshots.sql`; change them with a new migration if
  the university calendar moves.
- Academic calendar: stored in the `academic_years` and `academic_calendar_items` tables (2025/2026
  to 2027/2028 so far, from do.ku.edu.kw/academic-calendar-0). Add a new year with a migration like
  `supabase/migrations/20261128000000_academic_calendar.sql`. The year marked `is_current` opens
  first on the home page; to move it on, run
  `update public.academic_years set is_current = (start_year = 2026);` in the SQL editor.
- Student guides: `src/data/studentGuides.ts` (Google Drive file IDs per year).

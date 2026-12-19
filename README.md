# LoanGuard AI

Consumer credit shield for digital borrowers in Nigeria, Zambia and Zimbabwe.
It reads a loan agreement, marks the risky clauses, and helps a borrower file a
complaint with the regulator.

The backend is **Supabase** (auth + Postgres). When Supabase keys are missing,
the app still runs in local demo mode and keeps data in the browser.

## 1. Connect Supabase (5 minutes)

1. Create a project at <https://supabase.com/dashboard>.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`,
   and click **Run**. This creates the tables, security rules and starter data.
3. Open **Project Settings → API** and copy two values:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public key** → `VITE_SUPABASE_ANON_KEY`
4. Put them in `.env`:

   ```bash
   VITE_SUPABASE_URL="https://your-project.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-anon-key"
   ```

5. Restart the dev server (`bun run dev`).

In Supabase **Authentication → URL Configuration**, set the Site URL to your
app URL (for local work use `http://localhost:3000`).

### Optional: make the demo login use Supabase

Create the demo user in **Authentication → Users → Add user**:

| Field    | Value                   |
| -------- | ----------------------- |
| Email    | `demo@loanguard.africa` |
| Password | `LoanGuard2026`         |

Turn on **Auto Confirm User**. Until you create it, the demo login still works
in local demo mode on this device.

### Email confirmation

If **Authentication → Providers → Email → Confirm email** is on, new users
must click the link in their email before the first sign-in. The app shows
this message after sign-up.

## What is stored in Supabase

| Table              | Purpose                                   |
| ------------------ | ----------------------------------------- |
| `profiles`         | Name, market, verdict language, privacy   |
| `saved_audits`     | Saved contract checks (the audit ledger)  |
| `community_signals`| Borrower reports about lenders            |
| `signal_votes`     | One "I saw this too" vote per user        |

Row-level security is on for every table: a user can read and change only
their own profile and checks. Signed-in users can read all reports, post their
own, and vote once per report through the `vote_signal` function.

## Demo login

| Field    | Value                   |
| -------- | ----------------------- |
| Email    | `demo@loanguard.africa` |
| Password | `LoanGuard2026`         |

The demo account works in both modes: with Supabase keys, it runs in local
demo mode until the demo user exists in Supabase.

## Run locally

Requirements: Node.js 20+. A Gemini API key is optional.

```bash
bun install            # or: npm install
cp .env.example .env   # then fill in your values
bun run dev            # http://localhost:3000
```

## Sign-in gate

`Welcome` and `Method` are public pages. Every other page (Analyzer, Account,
Permissions, Ledger, Lenders, Trends, Rights, Complaint, Help) sends a guest to
the sign-in page (`#signin`). The visitor can sign in or create an account
there. After that the app opens the page they asked for, or the Ledger for the
Account link.

`GEMINI_API_KEY` in `.env` turns on the AI tools (contract review, rights
assistant, complaint wording). The model defaults to `gemini-3.5-flash`.
Change it with `GEMINI_MODEL` in `.env`.

The Analyzer page (also named Clause & Fee Review) has an AI assistant panel
directly under its page header, inside the signed-in area. It answers questions
about the current review: score, fees, flagged clauses, permissions and next
steps.

Without a Gemini key, the app still works:

- the analyzer uses its on-device rule engine,
- the rights assistant answers from its built-in borrower guide,
- the complaint builder uses its built-in factual formatter.

**Never commit `.env`.** `.gitignore` already blocks it. Only `.env.example`
goes to GitHub.

## Email delivery (Resend)

The Complaint Builder can email the redacted draft to the regulator, or send a
copy to the borrower. It uses the free Resend API (100 emails per day, 3,000
per month).

1. Create a free account at https://resend.com and make an API key.
2. Add the key to `.env`: `RESEND_API_KEY="re_..."`.
3. Set `EMAIL_FROM="LoanGuard <you@yourdomain.com>"` after you verify your
   domain in Resend. Without a verified domain, keep the default test sender
   (`onboarding@resend.dev`). Resend then delivers only to your Resend account
   email, so test with "Email Me a Copy" first.
4. Restart the server. `GET /api/health` shows `email.available: true`.

The route is `POST /api/email/complaint`. It needs a sign-in token when
Supabase is set up, and it allows 5 emails per 10 minutes per user.

For Supabase sign-up and password reset emails, set Resend as the custom SMTP
provider in the Supabase dashboard: Authentication > Emails > SMTP Settings.
Host `smtp.resend.com`, port `465`, username `resend`, password = your Resend
API key, sender = your verified address.

## Project structure

```
server/                  Express API
  index.ts               starts the HTTP server
  app.ts                 builds the app: JSON, API routes, frontend, errors
  config/env.ts          one place for env values and paths
  routes/
    index.ts             mounts /api routes and the AI guards
    health.route.ts      GET /api/health with service capabilities
    analyze.route.ts     POST /api/analyze
    chat.route.ts        POST /api/chat
    complaint.route.ts   POST /api/complaint-polish
    email.route.ts       POST /api/email/complaint
  services/ai.service.ts validation, prompts and Gemini calls
  services/email.service.ts redacted complaint email draft and recipients
  middleware/
    requireAuth.ts       checks the Supabase access token (when set up)
    rateLimit.ts         per-user limit for the AI routes
    errorHandler.ts      404 for unknown API routes and one error format
  ai/contractSchema.ts   Gemini response schema for the contract scan
  lib/                   Gemini client, Resend email client, PII redaction, error types
  views/frontend.ts      serves the built app or the Vite dev server
supabase/
  schema.sql             tables, row-level security, functions, starter data
src/
  app/
    App.tsx              composition root: routing, session, guards, layout
    AppRoutes.tsx        maps a page id to its screen
  pages/                 one component per screen; AuthPage is #signin
  components/
    layout/              Navbar, Footer
    ui/Motion.tsx        Reveal, TiltCard, Counter, spotlight hook
    auth/                LoginForm, SignUpForm
    analyzer/            AI assistant panel for the contract review
  hooks/
    useAuth.ts           Supabase Auth (or local demo mode) session
    useWorkspace.ts      saved checks, reports, preferences and handlers
    useHashRoute.ts      route sync through the URL hash
    usePersistentState.ts state saved to browser storage
  lib/
    supabase/client.ts   Supabase client from VITE_ env values; access token
    supabase/db.ts       profile, audit, signal and vote queries
    api/client.ts        JSON fetch helper; sends the sign-in token
    api/endpoints.ts     typed calls to the Express API routes
    storage/localStore.ts browser storage keys and helpers
    auth/demoAccount.ts  demo credentials and local session check
    localGuidance.ts     built-in answers when the AI service is off
  constants/navigation.ts nav items, page order, protected pages
  data/seedData.ts       demo data and the deterministic audit engine
  types/loanguard.ts     shared TypeScript types
  index.css              Tailwind theme tokens and design layer
```

Rules of thumb:

- A page never calls `fetch` directly. It calls a typed function from
  `lib/api/endpoints.ts`.
- `lib/api/client.ts` adds the Supabase access token to every API request.
- Supabase queries live in `src/lib/supabase/db.ts`, not in pages.
- Route text, page order and the protected list live in
  `constants/navigation.ts`.

## API

| Method | Path                     | Body                                     |
| ------ | ------------------------ | ---------------------------------------- |
| GET    | `/api/health`            | –                                        |
| POST   | `/api/analyze`           | `lender, jurisdiction, termsText, permissions` |
| POST   | `/api/chat`              | `message, dialect, jurisdiction, history` |
| POST   | `/api/complaint-polish`  | `regulator, lender, notes, evidence`      |

All errors return `{ "error": "message" }` with a matching status code.

AI routes have two guards in `server/routes/index.ts`:

- **Sign-in check** (`requireAuth`): when Supabase keys are in `.env`, the
  route needs `Authorization: Bearer <access token>`. The frontend sends it
  for you. Without Supabase keys the check is off (local demo mode).
- **Rate limit** (`createRateLimit`): 20 AI calls per user per minute by
  default. Change it with `AI_RATE_LIMIT_PER_MINUTE`.

## Checks

```bash
bun run lint    # tsc --noEmit
bun run build   # production bundle
```

## Disclaimer

LoanGuard AI is not a lender and does not give legal advice. It shows factual
risk indicators and statutory references only.

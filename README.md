# SIH NEW — Frontend

React SPA for the land-record digitization service: login, dashboard KPIs,
record browse/upload, review workspace, review queue, analytics, and admin
user management. Talks to the FastAPI backend in `../backend` through the
Vite dev proxy (`/api` → `http://localhost:8000`).

Stack: Vite 8 · React 19 · TypeScript 6 · Tailwind CSS 4 · React Router 7 ·
TanStack Query 5 · Axios · zod 4 · Recharts · sonner. Linting is oxlint.

## Quick start

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

The **backend must be running on :8000** (see the root README's backend quick
start) — all API calls go through the dev proxy, and login will fail without
it. Log in with a user created via `backend/scripts/create_admin.py`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on :5173, proxying `/api` to :8000 |
| `npm run build` | Type gate + production build (`tsc -b && vite build`) |
| `npm run preview` | Serve the `dist/` build (proxy **not** included — host the API behind the same origin) |
| `npm run lint` | oxlint |
| `npx vitest run` | Unit suite (jsdom + Testing Library), 60+ tests |

Type checking lives inside `npm run build`. A bare `npx tsc --noEmit` checks
nothing here: the root tsconfig is solution-style (`files: []`, project
references), which is also why `npm run build` runs `tsc -b`.

## Project structure

```
src/
├── api/            # one thin module per backend resource (axios `http` client)
│   ├── client.ts   #   instance + interceptors: Bearer header injection,
│   │               #   401 → silent POST /api/auth/refresh → retry once,
│   │               #   refresh failure → onUnauthorized → /login
│   ├── auth.ts     #   login/logout/refresh/me
│   ├── records.ts  #   list/detail/upload/bulk/review/audit/export + types
│   │               #   mirroring backend schemas field-for-field
│   ├── dashboard.ts, samples.ts, users.ts
├── auth/           # AuthContext (user in memory, access token in memory only),
│                   # RequireAuth / RequireRole route guards
├── components/
│   ├── layout/AppShell.tsx     # fixed sidebar + topbar, role-filtered nav,
│   │                           # collapses to a drawer under lg
│   ├── records/    # UploadDrawer (single/bulk/samples), FieldsTable,
│   │               # ConfidenceBar, AuditTimeline
│   └── ui/         # Button, Card, Badge, StatusBadge, Table, Tabs, Dialog,
│                   # Select, Input, Progress, StatCard, Skeleton, …
├── pages/          # Login, Dashboard, Records, RecordDetail, ReviewQueue,
│                   # Analytics, Admin, NotFound — lazy-loaded per route
├── lib/            # format.ts: confidence grades, status tones, formatters
└── tests/          # vitest suite
```

Cross-cutting behaviour: page data flows through TanStack Query (records list
and workspace poll while anything is `processing`); review actions are
optimistic; toasts come from sonner; every route sits inside a per-navigation
error boundary.

## Design system notes

- **Accent:** indigo (`indigo-600`) — brand mark, active nav, primary buttons,
  and the single app-wide `:focus-visible` ring defined in `index.css`.
- **Surfaces:** `slate` scale on a `slate-50` page, Inter as the UI font.
- **Status colors** (`src/lib/format.ts`, one ring-style badge per status):
  validated → emerald · needs_review → amber · human_verified → sky ·
  failed_ocr → rose · duplicate → violet · processing → slate with a pulse
  animation (the "still working" signal during polling).
- **Confidence grades** (0–100, spec thresholds): ≥ 90 Excellent (emerald),
  ≥ 75 Good (sky), ≥ 60 Fair (amber), below that Needs checking (rose);
  null renders an em dash.

## Roles matrix

The UI only hides what the backend already refuses; guards are convenience,
not enforcement.

| | Dashboard / Records / Detail / Analytics | Upload & bulk | Export | Review queue + record review | Admin |
|---|---|---|---|---|---|
| `operator` | yes | yes | yes | — | — |
| `reviewer` | yes | yes | yes | yes | — |
| `admin` | yes | yes | yes | yes | yes |

Everyone sees the same shell; the Review Queue and Admin nav items (and
routes) appear only for `canReview()` / `isAdmin()` users.

## Deviations from spec

- Records ledger omits spec §7's sortable columns (dropped by the plan; filters
  and status badges carry the triage workflow).
- Spec §8 error banners are partially implemented: Tesseract-missing 503 banner
  on the dashboard, 429 Retry-After toast, 500 correlation-ID quoting.
- The upload drawer surfaces the 503 (Tesseract missing) inline instead of a banner.
- React 19 shipped where the plan targeted React 18.
- The record-detail "Review" tab was folded into the Fields tab.

## Troubleshooting

- **Stuck in a 401 → /login loop.** The refresh cookie is stale (backend DB
  reset, rotated token family, or clock skew). Clear cookies for
  `localhost:5173` / `localhost:8000` and log in again.
- **"Network error" / proxy 500s on every API call.** The backend isn't
  running — start it first (`cd backend && python -m uvicorn app.main:app
  --port 8000`), the dev proxy has nothing to forward to.
- **Login says invalid credentials for a brand-new admin.** Email domain
  matters: reserved domains like `admin@sih.local` are rejected by the
  backend; seed users with a normal domain (`admin@example.com`).
- **Uploads hang in `processing`.** Bulk uploads run in the background; if a
  record never leaves `processing`, the backend process died mid-job — check
  its log, then re-upload.
- **Port 5173 already in use.** Vite will pick the next free port, but then
  the backend CORS allow-list (`http://localhost:5173`) rejects it — free the
  port instead.

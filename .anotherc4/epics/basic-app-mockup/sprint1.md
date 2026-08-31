# Sprint 1: Detailed app mockup

This sprint opens the epic **Basic app mockup** by turning the NikhilBil concept — today captured only in `PRD-GENERATED.md` and the C4 model at `.anotherc4/model.json` — into a real, clickable React application that runs in a browser. The repository is currently empty of code: `ls` shows only `README.md` (containing the single line `# NikhilBil`), `PRD-GENERATED.md`, and `.anotherc4/` (`model.json`, `epics/basic-app-mockup/epic.json`, `epics/basic-app-mockup/sprint1.json`). There is no `src/`, no `src-generated/`, no `package.json`, and no prior generated spec — so everything below is new code.

Per the sprint description ("make a mockup of the application, use only test data") this sprint builds **only** the `Web App (PWA)` container from the model (`container-web-app`: *React, TypeScript, Vite, PocketBase JS SDK, Service Worker*). The `PocketBase Backend` (`container-pocketbase`), `Service Scheduler & Notifier` (`container-scheduler`) and `Application Database` (`container-database`) are **not** built here; they are replaced by an in-memory mock data layer that exposes the same shape the PocketBase JS SDK will later return, so Sprint 2+ can swap the implementation without touching the UI. The deterministic business rules the PRD demands (§P0-5 status thresholds, §P0-6 DIY scoring) are implemented for real, as pure functions, because they are what makes the mockup behave like the product rather than look like a picture of it.

Delivered: a dashboard-led, dark, "super cool" prototype with a working garage, per-vehicle pages, a global service timeline, mileage updates, service logging, DIY guidance and settings — all driven by seeded test data, all mutations live in memory, and all core rules unit-tested.

## Outcome

When this sprint is done:

- `npm install && npm run dev` inside `web/` serves the app at `http://localhost:5173`, and `npm run build && npm run preview` serves the production bundle. No backend process, no network calls, no API keys.
- The app opens on **`/dashboard`** showing, across 3 seeded demo vehicles: overdue count, due-in-30-days count, projected 12-month spend, projected DIY saving, an "attention needed" list, a per-vehicle garage strip, and an upcoming-services chart.
- Every navigation item works (`/dashboard`, `/garage`, `/vehicle/:id`, `/timeline`, `/history`, `/settings`) and every primary action mutates the in-memory store with the UI updating immediately:
  - **Update mileage** on a vehicle → mileage-driven due mileages/statuses recompute across that vehicle's timeline.
  - **Mark as done** on a timeline entry → entry rolls forward to `performed_at + interval_months` / `mileage + interval_km`, and a history row appears.
  - **Snooze** 7/30/90 days → entry leaves the default timeline and appears under the Snoozed toggle.
  - **Add vehicle** (manual entry + a *simulated* VIN lookup that resolves from a local fixture) → new vehicle appears in the garage with an auto-seeded plan.
  - **Change DIY skill level / tools** in Settings → DIY verdict badges across the timeline change immediately (raising skill 2 → 4 flips at least one task from `workshop` to `diy_ok`).
- `npm test` passes, with the interval and DIY-scoring rules covered by table-driven unit tests and the dashboard/timeline covered by component tests.
- The prototype is visibly polished: dark theme, gradient/glass surfaces, status and DIY colour system, animated transitions, responsive down to 390 px wide.

Explicit non-outcomes for this sprint: no PocketBase, no `pb_migrations`, no `pb_hooks`, no real VIN API, no auth, no push/email, no Docker, no service worker.

## Locked decisions

Each decision is anchored either to the PRD's Tech Stack table (`PRD-GENERATED.md` lines 54–71), its Repository layout block (lines 338–355), or to what the empty repo forces.

1. **Directory: `web/`, exactly as the PRD's repository layout specifies.** The layout block reserves `/web` for the "React + Vite + TypeScript app" and `/pb` for PocketBase. Building in `web/` now means Sprint 2 adds `pb/` beside it with zero moves. Repo root stays as it is (`README.md`, `PRD-GENERATED.md`, `.anotherc4/`).
2. **Vite + React 18 + TypeScript, scaffolded manually (not via `npm create vite`).** PRD picks Vite and React 18 + TS. Files are written explicitly so the agent controls `tsconfig`, aliases and test config. Node v24.11.1 is installed locally, so Vite 5+ toolchain is fine.
3. **Tailwind CSS for styling; hand-rolled primitives instead of installing shadcn/ui.** PRD names "Tailwind CSS + shadcn/ui". shadcn's CLI generates components into the repo and pulls a Radix dependency tree; for a mockup that is overhead. We write four small primitives (`Card`, `Badge`, `Button`, `Modal`) under `web/src/components/ui/` using the same class-variance idiom shadcn produces, so a later `shadcn add` is a drop-in. Tailwind carries the "super cool" acceptance criterion.
4. **React Router (`react-router-dom` v6) with the exact routes the PRD names.** PRD line 64 lists `/garage`, `/vehicle/:id`, `/timeline`, `/settings`; the sprint adds a dashboard, so `/dashboard` is the index redirect target and `/history` is added for §P0-7. This satisfies P1-3 "Multi-vehicle Dashboard" as the app's front door.
5. **No `pocketbase` SDK dependency and no TanStack Query in this sprint.** The sprint says "use only test data". Installing the SDK with nothing to talk to adds a dead dependency; TanStack Query caches server state that does not exist. Instead: a single **`MockDataProvider`** React context in `web/src/mocks/MockDataProvider.tsx` holding all state in `useReducer`, exposed through hooks (`useVehicles`, `useTimeline`, `useHistory`, `useDiyProfile`) whose **return shapes match what `pb.collection(...).getFullList()` will return** — arrays of records with `id`, `created`, `updated` and relation-id fields. Sprint 2 reimplements those hooks against `web/src/lib/pb.ts` (the PRD's designated SDK module) and the views do not change.
6. **Domain types live in `web/src/types/domain.ts`, named and shaped exactly as the PRD's collections.** `Vehicle` (PRD line 96), `MileageReading` (line 112), `ServiceTask` (line 126), `VehicleServicePlan` (line 128), `ServiceHistory` (line 181), `DiyProfile` (line 157), `NotificationPrefs` (line 211). Status union is `'upcoming' | 'due_soon' | 'overdue' | 'snoozed'`; DIY verdict union is `'diy_ok' | 'diy_stretch' | 'workshop'`. Getting these names right now is the whole point of a mockup that survives into Sprint 2.
7. **Pure rule modules mirror the PRD's backend module names, in TypeScript, under `web/src/lib/`.** PRD line 173 requires the scorer to be a pure function in `pb_hooks/lib/diyScore.js`; the mockup ships `web/src/lib/diyScore.ts` and `web/src/lib/intervals.ts` with identical function signatures and semantics, so Sprint 2 ports them to JSVM hooks by transliteration rather than redesign. **No React import in either file** — they must remain unit-testable in isolation.
8. **Distances in kilometres, money in minor units with an ISO code, timestamps ISO-8601 UTC** — the PRD's cross-cutting "Units"/"Time" rules (lines 362–363). Currency for the seed data is `SEK`, matching the PRD's own example ("save ~1 200 kr", line 172). Display formatting is centralised in `web/src/lib/format.ts`.
9. **Deterministic "today" via an injectable clock.** All due-date maths takes a `now: Date` argument; the app passes `new Date()`, tests pass a frozen `new Date('2026-08-28T09:00:00Z')` (today's date). Seed data is generated **relative to that anchor** so the demo always shows a realistic mix — 2 overdue, ~4 due-soon, the rest upcoming — instead of rotting.
10. **Seed data: 3 vehicles, ~14 catalogue tasks, ~30 plan entries, ~12 history rows, in `web/src/mocks/seed/`.** The PRD's §P0-4 asks for ≥25 catalogue tasks in the real product; a mockup needs breadth of *kinds*, not volume, so we seed 14 tasks that cover every `category` and every DIY branch — including `workshop_only` (statutory inspection, A/C service) and one task missing a tool the demo profile lacks. Vehicles: a petrol manual (Volvo V70, high mileage, 2 overdue items), a diesel automatic (VW Passat), and an **EV** (Tesla Model 3) — the EV exists specifically to demonstrate the PRD rule "a vehicle with an EV powertrain does not get oil-change or spark-plug entries" (line 135).
11. **Testing: Vitest + React Testing Library + jsdom**, per the PRD's testing row. No Playwright this sprint — there is no auth or realtime flow to E2E, and the PRD's E2E cases (two browser contexts, line 148) need a real backend.
12. **Charts: a hand-written SVG bar/timeline chart in `web/src/components/charts/UpcomingSpendChart.tsx`.** One chart with 12 monthly bars does not justify a charting dependency, and hand-rolled SVG inherits the Tailwind palette exactly.
13. **A visible "MOCK DATA" pill in the top bar and a "Reset demo data" button in Settings.** Everything is in memory and a refresh already resets it; the pill prevents anyone mistaking the prototype for a working backend, and the button makes demoing repeatable without a reload.

## Implementation

### Step 0 — Repo scaffold

Create `web/` at `/Users/adam.haeger/Projects/nikhilbil/web/`. Add a root `.gitignore` (currently absent) containing `node_modules/`, `dist/`, `.DS_Store`, `*.local`.

`web/package.json` — deps: `react`, `react-dom`, `react-router-dom`. devDeps: `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `postcss`, `autoprefixer`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@types/react`, `@types/react-dom`, `clsx`. Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `test` (`vitest run`), `test:watch`, `typecheck`.

Also add: `web/vite.config.ts` (React plugin, `@` → `./src` alias, `test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts' }`), `web/tsconfig.json` + `tsconfig.node.json` (strict, `paths: { "@/*": ["./src/*"] }`), `web/tailwind.config.js`, `web/postcss.config.js`, `web/index.html`, `web/src/main.tsx`, `web/src/index.css`, `web/src/test/setup.ts` (imports `@testing-library/jest-dom`).

Update the root `README.md` — it currently contains only `# NikhilBil` — with a "Prototype (Sprint 1)" section: how to run, that all data is mock/in-memory, and the route list.

### Step 1 — Design system (`web/src/index.css`, `web/tailwind.config.js`)

Extend the Tailwind theme rather than sprinkling hex values:

- Base surfaces: `bg-[#0B0F17]` app background, `#131A26` card, `#1B2536` raised; text `#E6EDF7` / muted `#8A97AC`.
- Accent: `brand` cyan-teal ramp (`#22D3EE` → `#2DD4BF`), used for primary actions and the active nav pill.
- Semantic status colours, used **only** through `Badge` variants: `overdue` `#F43F5E`, `due_soon` `#F59E0B`, `upcoming` `#38BDF8`, `snoozed` `#64748B`.
- DIY verdict colours: `diy_ok` `#34D399`, `diy_stretch` `#FBBF24`, `workshop` `#A78BFA`.
- A `.glass` utility (translucent background, `backdrop-blur`, 1 px hairline border) and a `.glow` utility (soft coloured box-shadow) for stat tiles.
- Font stack: system UI; tabular numerals (`font-variant-numeric: tabular-nums`) on every number so stat tiles do not jitter.
- Motion: a `fade-up` keyframe used for card entrance, gated behind `@media (prefers-reduced-motion: reduce)`.

Primitives in `web/src/components/ui/`: `Card.tsx`, `Badge.tsx` (variants keyed by the status/verdict unions above), `Button.tsx` (`primary | ghost | danger`), `Modal.tsx` (focus trap, Esc to close, `role="dialog"`, `aria-modal`), `StatTile.tsx` (label, big number, delta line, optional glow), `EmptyState.tsx`.

### Step 2 — Domain types (`web/src/types/domain.ts`)

Declare the interfaces named in decision 6, field-for-field from the PRD's data blocks. Every record type gets `id: string`, `created: string`, `updated: string` (PocketBase's own envelope). Relations are **id strings** (`vehicle: string`, `service_task: string | null`), never nested objects — this is what the SDK returns without `expand`, and modelling it now avoids a rewrite later. Export the unions `ServiceStatus`, `DiyVerdict`, `ServiceCategory`, `FuelType`.

Add `web/src/types/view.ts` for view-models the UI needs but the DB doesn't store — notably `TimelineEntry` (a `VehicleServicePlan` joined with its `ServiceTask` and `Vehicle`, plus computed `daysUntilDue`, `kmUntilDue`, `bucket`).

### Step 3 — Pure rules (`web/src/lib/`)

**`intervals.ts`**
- `deriveKmPerDay(readings: MileageReading[], vehicle: Vehicle): number` — PRD §P0-3: with ≥2 readings spanning ≥30 days use the observed rate, else `annual_mileage_estimate / 365`.
- `computeNextDue(plan, opts): { next_due_at: string | null; next_due_mileage: number | null }` — `last_done_at + interval_months`, `last_done_mileage + interval_km`; either interval may be null.
- `computeStatus(plan, { now, currentMileage, kmPerDay }): ServiceStatus` — PRD line 146 exactly: `overdue` when `now > due date` **or** `currentMileage > due mileage`; `due_soon` within 30 days **or** 1 000 km; else `upcoming`. `snoozed_until > now` wins over everything.
- `effectiveDueDate(plan, kmPerDay)` — projects the mileage-based due into a date and returns the earlier of the two, so the timeline can sort by one comparable key.
- `bucketFor(effectiveDue, now): 'overdue' | 'due_now' | 'next_3_months' | 'next_12_months' | 'later'` — the five groups from PRD line 144.
- `rollForward(plan, { performed_at, mileage })` — PRD line 185.

**`diyScore.ts`** — `scoreTask(task: ServiceTask, profile: DiyProfile): { verdict: DiyVerdict; reason: string }`, implementing the PRD's rule ladder (lines 161–166) **in that precedence order**: `workshop_only` → missing `required_tools` (reason must name the missing tools) → `has_workspace === 'none'` → `difficulty <= skill_level` = `diy_ok` → `== skill_level + 1` = `diy_stretch` → else `workshop`; then the promote-one-step bonus when `task.key ∈ profile.completed_task_keys`, which must **never** override the first three gates and never exceed `diy_ok`.

**`format.ts`** — `formatKm`, `formatMoney(minorUnits, 'SEK')`, `formatRelativeDue(date, now)` ("3 weeks overdue", "in 12 days"), `formatDate`.

### Step 4 — Mock data layer (`web/src/mocks/`)

- `seed/serviceTasks.ts` — the 14 catalogue records (decision 10), each with `key`, `category`, `default_interval_months`, `default_interval_km`, `difficulty` 1–5, `required_tools`, `workshop_only`, `est_parts_cost`, `est_workshop_cost`, `est_duration_minutes`. Include `annual_inspection` and `ac_service` with `workshop_only: true`, and `cambelt` with `required_tools: ['engine support bar', 'torque wrench']` so a tool gate is demonstrable.
- `seed/vehicles.ts` — the 3 vehicles from decision 10, with photos referenced as local files in `web/public/demo/` (or a CSS gradient placeholder if no image is added — do not hotlink external images).
- `seed/buildSeed.ts` — `buildSeed(now: Date)` returns the whole dataset (`vehicles`, `mileage_readings`, `service_tasks`, `vehicle_service_plans`, `service_history`, `diy_profile`, `notification_prefs`), generating `last_done_at`/`last_done_mileage` **relative to `now`** so the demo shows exactly 2 overdue and ~4 due-soon entries. Skip oil/spark-plug plan entries for the EV (PRD line 135). Seeded `diy_profile`: `skill_level: 2`, `has_workspace: 'driveway'`, `owned_tools: ['socket set','trolley jack','axle stands','oil drain pan']` — deliberately missing the torque wrench so the tool gate is visible on day one.
- `seed/vinLookup.ts` — `lookupVin(vin: string): Promise<Partial<Vehicle> | null>`, resolving from a 3-entry fixture after a `setTimeout` of ~700 ms to fake latency; unknown VIN resolves `null` so the "Couldn't look that up — fill it in manually" path (PRD line 100) is reachable in the mockup.
- `MockDataProvider.tsx` — `useReducer` store plus actions: `ADD_VEHICLE`, `DELETE_VEHICLE`, `UPDATE_MILEAGE`, `LOG_SERVICE`, `SNOOZE_PLAN`, `TOGGLE_PLAN_ENABLED`, `UPDATE_PLAN_INTERVALS`, `UPDATE_DIY_PROFILE`, `UPDATE_PREFS`, `RESET`. **All recomputation is centralised in one `recompute(state, now)` helper** that re-runs `computeNextDue` / `computeStatus` / `scoreTask` over every plan entry and is called at the end of every mutating action — this is the mockup's stand-in for the PRD's cron + hooks (§P0-8) and keeps the "recompute is idempotent" property testable.
- `hooks.ts` — `useVehicles()`, `useVehicle(id)`, `useTimeline(filters?)` (returns `TimelineEntry[]` already joined, sorted and bucketed), `useHistory(vehicleId?)`, `useDiyProfile()`, `useDashboardStats()`, `useMockActions()`.

Accept a `now` prop on `MockDataProvider` (defaulting to `new Date()`) so tests can freeze the clock.

### Step 5 — Shell and routing

`web/src/App.tsx` — `<MockDataProvider>` wrapping `<BrowserRouter>` and the route table:

| Route | Component |
|---|---|
| `/` | `<Navigate to="/dashboard" replace />` |
| `/dashboard` | `features/dashboard/DashboardPage.tsx` |
| `/garage` | `features/garage/GaragePage.tsx` |
| `/vehicle/:id` | `features/vehicle/VehiclePage.tsx` |
| `/timeline` | `features/timeline/TimelinePage.tsx` |
| `/history` | `features/history/HistoryPage.tsx` |
| `/settings` | `features/settings/SettingsPage.tsx` |
| `*` | `features/NotFound.tsx` |

Feature folders match the PRD layout line 352 (`/src/features/{auth,garage,vehicle,timeline,history,diy,settings}`) minus `auth`, which is out of scope this sprint.

`web/src/components/layout/AppShell.tsx` — collapsible left sidebar (icon + label nav, active item gets the brand pill), top bar with the app name, a global vehicle switcher, the **MOCK DATA** pill, and a bottom tab bar under the `md` breakpoint.

### Step 6 — Dashboard (`features/dashboard/`)

The sprint's headline requirement. `DashboardPage.tsx` composes:

1. **Hero row** — four `StatTile`s from `useDashboardStats()`: *Overdue* (red glow when > 0), *Due in 30 days*, *Projected 12-month spend* (PRD §P1-1), *You could save* (sum of `est_workshop_cost − est_parts_cost` over `diy_ok` entries).
2. **Needs attention** — the top 5 overdue/due-soon `TimelineEntry`s, each row: vehicle nickname, task name, relative due, status badge, DIY badge, and inline **Mark as done** / **Snooze** actions that mutate the store in place.
3. **Garage strip** — a `VehicleCard` per vehicle exactly as PRD §P1-3 line 240 specifies (photo, nickname, current mileage, next due task with date, red overdue-count badge), sorted so anything overdue comes first (line 241). Clicking navigates to `/vehicle/:id`.
4. **`UpcomingSpendChart`** — 12 monthly SVG bars, each split DIY-parts vs workshop cost, with a hover tooltip.
5. **DIY split donut** — counts of `diy_ok` / `diy_stretch` / `workshop` across the timeline, linking into `/timeline` with that filter pre-applied.

### Step 7 — Remaining features

- **`features/garage/GaragePage.tsx`** — responsive card grid reusing `VehicleCard`; "Add vehicle" opens `AddVehicleModal.tsx` with a VIN field (17-char validation), a **Look up** button calling `seed/vinLookup.ts` with a spinner, the failure message on `null`, and always-editable fields. Submitting dispatches `ADD_VEHICLE`, which seeds plan entries from the catalogue filtered by `fuel_type`/`transmission`.
- **`features/vehicle/VehiclePage.tsx`** — header (photo, nickname, make/model/year/engine, mileage with an "Update mileage" button opening `UpdateMileageModal.tsx`, which rejects a lower reading unless "odometer replaced/corrected" is ticked — PRD line 116), then tabs: **Timeline** (this vehicle, with category and DIY filters), **History** (reverse-chronological, total spend, DIY-vs-workshop split), **Plan** (enable/disable an entry, edit intervals inline).
- **`features/timeline/TimelinePage.tsx`** — all vehicles, grouped under the five bucket headings from PRD line 144, filter chips for vehicle / category / DIY verdict, and a "Show snoozed" toggle. Row actions: **Mark as done** (opens `LogServiceModal` prefilled with today + current mileage), **Snooze** (7/30/90), **Details** (drawer showing required tools, duration, parts cost, and the workshop-cost delta — PRD line 172).
- **`features/history/HistoryPage.tsx`** — all logged services across vehicles, totals, DIY-vs-workshop spend split, and **Export CSV / Export JSON** buttons generating a client-side `Blob` download (PRD line 189). Also a "Log ad-hoc service" action (line 188).
- **`features/settings/SettingsPage.tsx`** — the DIY profile wizard/editor (skill level 1–5 slider, workspace radio, owned-tools checkbox grid) writing through `UPDATE_DIY_PROFILE`; notification preferences (email/push toggles, lead time 0–60 days) as **visibly non-functional mock switches** labelled "wired up in a later sprint"; unit preference; and **Reset demo data**. Changing skill level must visibly re-badge the timeline — this is the demo moment for §P0-6.

Every page must have a designed empty state (via `EmptyState`) — a user who deletes all three demo vehicles should still see something intentional.

## Test-first plan

**Tests are written FIRST. The implementing agent writes the test files listed below, runs them (they fail — red), and then STOPS and presents them to the USER. The USER reviews and explicitly approves the tests. ONLY THEN does implementation of the corresponding source begin.** Do not write `intervals.ts`, `diyScore.ts`, the provider, or any page component before the user has approved the test suite. The one exception is the type-only file `web/src/types/domain.ts` and the Step 0 scaffold config, which the tests must import to compile — those may be created up front, with no logic in them.

Test files to write, in this order:

**`web/src/lib/__tests__/intervals.test.ts`**
1. `deriveKmPerDay` — 2 readings spanning 90 days → observed rate; readings spanning 10 days → falls back to `annual_mileage_estimate / 365`; a single reading → fallback; zero readings → fallback.
2. `computeNextDue` — months-only interval; km-only interval; both; `last_done_at` null → null due date.
3. `computeStatus` table, ≥12 rows against a frozen `now = 2026-08-28T09:00:00Z`: past due date → `overdue`; mileage past due mileage but date in future → `overdue`; 20 days out → `due_soon`; 400 km remaining → `due_soon`; 200 days and 20 000 km out → `upcoming`; `snoozed_until` in the future → `snoozed` regardless of being overdue; `snoozed_until` in the past → falls back to the real status.
4. `bucketFor` — one case per bucket, plus the exact boundaries (day 0, day 30, day 90, day 365).
5. `rollForward` — a completed 12-month/15 000 km task moves due date exactly 12 months on and due mileage exactly 15 000 km on from the logged values.
6. **Idempotency**: running the recompute over a seeded dataset twice produces deeply-equal plan records (PRD line 200).

**`web/src/lib/__tests__/diyScore.test.ts`** — a table of **≥15 cases** (PRD line 173), covering at minimum: `workshop_only` beats a level-5 profile; a missing required tool → `workshop` with the tool named in `reason`; `has_workspace: 'none'` → `workshop`; `difficulty === skill_level` → `diy_ok`; `difficulty === skill_level + 1` → `diy_stretch`; `difficulty === skill_level + 2` → `workshop`; prior-experience promotion `workshop → diy_stretch` and `diy_stretch → diy_ok`; promotion capped at `diy_ok`; promotion does **not** override `workshop_only` or a missing tool; and every `reason` string is non-empty.

**`web/src/lib/__tests__/format.test.ts`** — km/money/relative-date formatting, including the "overdue" wording and the `SEK` minor-unit conversion.

**`web/src/mocks/__tests__/seed.test.ts`**
1. `buildSeed(frozenNow)` yields 3 vehicles, ≥14 catalogue tasks, ≥25 plan entries and ≥10 history rows.
2. Exactly 2 entries are `overdue` and at least 3 are `due_soon` at the frozen `now` — the demo dataset is deterministic.
3. The EV has **no** plan entry whose task key is `engine_oil` or `spark_plugs` (PRD line 135).
4. Every plan entry references a real vehicle id and a real task id.

**`web/src/mocks/__tests__/actions.test.tsx`** (provider via `renderHook` with a frozen `now`)
1. `UPDATE_MILEAGE` past a due mileage flips that entry to `overdue`.
2. `UPDATE_MILEAGE` with a lower value and no correction flag is rejected and leaves state unchanged.
3. `LOG_SERVICE` adds a history row **and** rolls the plan entry forward (asserting the new `next_due_at`/`next_due_mileage`).
4. `SNOOZE_PLAN` 30 → entry status `snoozed` and excluded from `useTimeline()`'s default result, included when `includeSnoozed` is set.
5. `UPDATE_DIY_PROFILE` skill 2 → 4 flips at least one entry from `workshop` to `diy_ok` (PRD line 171).
6. `ADD_VEHICLE` seeds plan entries; adding an EV seeds none of the oil/plug tasks.
7. `RESET` restores state deeply equal to `buildSeed(frozenNow)`.

**`web/src/features/dashboard/__tests__/DashboardPage.test.tsx`** — renders inside the provider with a frozen clock: the four stat tiles show the values computed from the seed; the overdue tile shows `2`; the "needs attention" list shows the overdue entries first; three vehicle cards render, with the overdue vehicle first; clicking **Mark as done** on the first row and confirming removes it from "needs attention" and decrements the overdue tile.

**`web/src/features/timeline/__tests__/TimelinePage.test.tsx`** — all five bucket headings render for the seed; filtering by DIY verdict `diy_ok` leaves only `diy_ok` rows; the snoozed toggle reveals a snoozed entry; snoozing a row moves it out of the default list.

**`web/src/features/settings/__tests__/SettingsPage.test.tsx`** — moving the skill slider 2 → 4 dispatches the profile update and the DIY badge for a known task changes from `workshop` to `diy_ok`.

Run `npm test` after writing them; the expected state at hand-off to the user is **all listed tests present and failing for the right reason** (missing implementation, not import/type errors). After approval, implement Steps 1–7 until green.

## End state (must be approved by the user)

The sprint is complete only when the user has personally run the prototype and confirmed every box:

- [ ] **Tests were approved first.** The user reviewed the failing test suite before any implementation code was written, and approved it.
- [ ] `cd web && npm install && npm run dev` starts cleanly and `http://localhost:5173` opens on `/dashboard` with no console errors.
- [ ] `npm run build` succeeds with no TypeScript errors; `npm run preview` serves the built app and it behaves identically.
- [ ] `npm test` is fully green, including ≥15 `diyScore` cases and the interval/status table.
- [ ] **Dashboard** shows the four stat tiles, the "needs attention" list, three vehicle cards (overdue vehicle first, with a red overdue-count badge), the 12-month spend chart and the DIY split — all from seeded test data.
- [ ] Every route in the Step 5 table is reachable from the navigation and renders real content; no dead links, no placeholder "TODO" screens.
- [ ] **Basic functionality demonstrably works, in the browser:** update mileage → statuses change; mark as done → the entry rolls forward and a history row appears; snooze → the entry leaves the default timeline and returns under the Snoozed toggle; add a vehicle (both simulated-VIN-lookup and manual paths, including the failed-lookup message) → it appears in the garage with a seeded plan; raise DIY skill 2 → 4 in Settings → at least one badge flips from `workshop` to `diy_ok`; export CSV and JSON download real files.
- [ ] The EV shows no oil-change or spark-plug entries.
- [ ] **It looks super cool**: dark themed, consistent status/DIY colour system, glass/gradient surfaces, entrance animation, tabular numerals, and a usable layout at 390 px, 768 px and 1440 px widths. The user's aesthetic judgement is the final gate on this criterion; if they want it different, it is changed before sign-off.
- [ ] The **MOCK DATA** pill is visible on every screen and **Reset demo data** restores the seed.
- [ ] No backend, no network requests to any external host (verify: DevTools Network tab shows only local assets), no secrets, no `pb/` directory, no `pocketbase` dependency in `web/package.json`.
- [ ] Root `README.md` documents how to run the prototype and states plainly that all data is mock and in-memory.

The user must explicitly say the prototype is approved. Anything they flag — especially on the look-and-feel criterion — is fixed within this sprint, not deferred.

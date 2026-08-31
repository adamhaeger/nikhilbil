# NikhilBil

## Overview

NikhilBil is a self-hosted-friendly web app (PWA) that turns car maintenance from "something you try to remember" into a concrete, forward-looking plan. An owner registers each vehicle by VIN or registration plate, NikhilBil resolves the make/model/year/engine and pulls a factory maintenance schedule, and then builds a timeline of upcoming services driven by both time intervals (annual/biennial) and mileage intervals. When a service comes due, the owner gets a push notification and an email. Crucially for enthusiasts, every task on the timeline is scored against the owner's own DIY experience profile and tools, so the app says "you can do this one in your driveway — here's the parts list" versus "book this at a workshop".

The value: one place that knows what each of your cars needs, when, and which jobs are worth doing yourself.

## Problem & Audience

**Problem.** Car owners today track servicing in their heads, in a paper service book in the glovebox, or in a spreadsheet. Three failure modes follow:

1. **Forgotten services.** Annual or mileage-based items (oil, brake fluid, cambelt, coolant, MOT/inspection) slip past their due date, causing avoidable wear, failed inspections and voided warranties.
2. **No forward view.** Owners cannot see what's coming in the next 3/6/12 months, so they can't budget money or garage time, and they can't batch jobs into one weekend.
3. **Unnecessary workshop bills.** Enthusiasts are capable of doing many jobs themselves but don't know which items on a factory schedule are realistically DIY-able for their skill level, tools and car — so they either overpay for a trivial job or attempt something beyond them.

**Audience.** Car enthusiasts: people who own one to five cars, care about maintaining them properly, keep records, and do at least some of their own wrenching. They range from "I change my own oil and filters" to "I've done a clutch on the driveway". Secondary: meticulous owners who don't wrench at all but want the timeline and reminders, and who will always be told "book a workshop".

## Goals & Success Criteria

Each criterion below is testable and should be covered by an automated test or a documented manual acceptance script.

**Onboarding & garage**
- A new user can sign up with email/password or Google OAuth2 and land on an empty garage in under 60 seconds.
- A user can add a vehicle by VIN or registration plate and have make, model, year and engine pre-filled automatically in ≤ 5 seconds; if the lookup fails or is unavailable, the same form can be completed manually and the vehicle still saves.
- A user can add and manage at least 5 vehicles, each with an optional photo, and switch between them from a garage view.

**Timeline & scheduling**
- After a vehicle is added with a mileage reading and a factory schedule, the app renders a timeline of ≥ 5 upcoming service tasks with a computed due date and/or due mileage for each, without any further user input.
- Each timeline entry shows status `upcoming` / `due_soon` / `overdue`, computed from both date and mileage, whichever comes first.
- Updating a vehicle's odometer reading recomputes all mileage-driven due dates within 5 seconds and the open timeline view updates without a page reload (realtime subscription).
- Logging a completed service moves it into history and schedules the next occurrence at `completed_at + interval_months` and `completed_mileage + interval_km`.

**DIY guidance**
- Every timeline entry carries a DIY verdict of `diy_ok`, `diy_stretch`, or `workshop`, plus a one-line reason (e.g. "needs a torque wrench and axle stands — you've logged 3 brake jobs").
- The verdict for a given task changes when the user raises their DIY skill level or adds a required tool, and this is demonstrated by a test.
- Tasks that legally or practically require a workshop (e.g. statutory inspection, A/C regas, ECU work) are always `workshop` regardless of skill level.

**Notifications**
- A user who opts in to Web Push receives a notification within 24 hours of a service becoming due, and receives at most one notification per task per due event (no duplicates on repeated cron runs).
- Every due-service notification also produces an email via SMTP, subject to a per-user "email reminders" preference.
- A daily cron job processes 1,000 vehicles in under 60 seconds on a single-container deployment.

**Data & access**
- A user can never read or write another user's vehicles, plans, history, files or skill profile — enforced by PocketBase collection rules and verified by a negative-path integration test per collection.
- All service history for a vehicle can be exported as JSON/CSV from the UI.

**Quality bar**
- The PWA is installable, passes a Lighthouse PWA audit, and the garage + timeline views render usable (read-only) from cache when offline.
- Backend hook logic (interval computation, DIY scoring, notification dedupe) has ≥ 80% unit test coverage.

## Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Backend | **PocketBase (Go, single binary)** | User's stated preference; gives auth, REST CRUD, realtime SSE, file storage and an admin UI out of the box with zero backend boilerplate. |
| Database | **SQLite (embedded in PocketBase)** | Ships inside PocketBase; a single-file DB is more than sufficient for per-user garage data and makes backup a file copy. |
| Backend logic | **PocketBase JSVM hooks + cron (`pb_hooks/*.pb.js`)** | Lets scheduling, DIY scoring and notification dispatch run inside the same process as the data, with no separate service to deploy. |
| File storage | **PocketBase file fields → local filesystem, S3-compatible in production** | Native to PocketBase; the same API serves vehicle photos and receipts, and swaps to S3 by config alone. |
| Frontend | **React 18 + TypeScript** | User's stated preference; TypeScript keeps the generated PocketBase collection types honest across the timeline logic. |
| Build tooling | **Vite** | Fast dev server and first-class PWA plugin support. |
| Backend client | **PocketBase JS SDK (`pocketbase`)** | Official client: auth store, typed CRUD, and `subscribe()` for realtime timeline updates. |
| Server state | **TanStack Query** | Caches list/detail queries and gives a clean place to invalidate on realtime events. |
| Routing | **React Router** | Standard SPA routing for `/garage`, `/vehicle/:id`, `/timeline`, `/settings`. |
| UI | **Tailwind CSS + shadcn/ui** | Accessible primitives (dialog, form, toast) with minimal custom CSS; suits a data-dense timeline. |
| PWA / offline | **`vite-plugin-pwa` (Workbox) + Service Worker** | Generates the manifest and precache; the same SW receives Web Push events. |
| Push | **Web Push (VAPID) via `web-push`, FCM as delivery backend** | Standards-based browser push; no app store required. |
| Email | **SMTP provider (Postmark/Resend/Mailgun) configured in PocketBase** | PocketBase already sends verification/reset mail over SMTP; reminders reuse the same channel. |
| Vehicle data | **Third-party VIN/plate lookup REST API** (e.g. NHTSA vPIC for free VIN decode, a commercial provider for plate + schedules) | Removes manual data entry and seeds the factory maintenance schedule. |
| Testing | **Vitest + React Testing Library (frontend), Vitest for hook logic, Playwright for E2E** | One test runner across the stack; Playwright covers the sign-up → add car → see timeline path. |
| Deployment | **Docker image (PocketBase binary + built SPA served from `pb_public/`)** | Single container, single volume — matches the "one binary" model and is trivially self-hostable. |

## Features

Prioritized: P0 features are required for the first release; P1 features complete the intended experience; P2 are stretch items for the same version if time allows.

---

### P0-1 — Accounts & Authentication

Email/password and OAuth2 (Google, GitHub) sign-in backed by PocketBase's `users` auth collection, with email verification and password reset.

**Acceptance criteria**
- `POST` sign-up with email + password creates a user, sends a verification email via SMTP, and returns an auth token.
- Google and GitHub sign-in buttons complete an OAuth2 flow through PocketBase and land the user on `/garage`.
- Unverified users can sign in but see a persistent "verify your email" banner; reminder emails are suppressed until verified.
- Password reset email arrives and the reset link successfully sets a new password.
- The auth token is persisted in the SDK auth store and survives a page reload; expiry redirects to `/login`.

---

### P0-2 — Garage & Vehicle Management

CRUD for vehicles, with VIN/plate lookup pre-filling technical details and an optional photo.

**Data (`vehicles` collection):** `owner` (relation → users), `nickname`, `vin`, `plate`, `make`, `model`, `year`, `engine`, `fuel_type`, `transmission`, `current_mileage`, `mileage_updated_at`, `annual_mileage_estimate` (default 15000), `photo` (file), `purchased_at`, `notes`, `lookup_source`, `lookup_raw` (json).

**Acceptance criteria**
- "Add vehicle" accepts a VIN (17 chars, validated) or a plate + country code; on submit the backend calls the Vehicle Data / VIN Lookup API and pre-fills make/model/year/engine/fuel/transmission.
- Lookup failure or timeout (> 5s) degrades gracefully: the user sees "Couldn't look that up — fill it in manually" and every field remains editable.
- Every field returned by lookup is user-overridable; overrides are never clobbered by a later re-lookup.
- Uploading a photo stores it in File Storage and the garage grid renders a thumbnail; photos > 10 MB are rejected client- and server-side.
- Deleting a vehicle cascades to its planned services, history and files, after an explicit confirmation dialog naming the vehicle.
- A user requesting another user's vehicle ID receives 404/403.

---

### P0-3 — Odometer Log

Lightweight mileage tracking, since mileage drives half of all service intervals.

**Data (`mileage_readings`):** `vehicle`, `recorded_at`, `mileage`, `source` (`manual` | `service_log`).

**Acceptance criteria**
- The vehicle page has a prominent "Update mileage" action; entering a value writes a reading and updates `vehicles.current_mileage`.
- A reading lower than the vehicle's current mileage is rejected with a clear error unless the user ticks "odometer replaced/corrected".
- With ≥ 2 readings spanning ≥ 30 days, the app derives an average km/day and uses it to project mileage-based due dates; with fewer readings it falls back to `annual_mileage_estimate`.
- Saving a reading triggers timeline recomputation for that vehicle.

---

### P0-4 — Service Catalogue & Vehicle Service Plan

A seeded catalogue of standard service tasks plus per-vehicle plan entries with intervals.

**Data (`service_tasks` — catalogue):** `key`, `name`, `description`, `category` (fluids | brakes | engine | tyres | filters | electrical | inspection | bodywork), `default_interval_months`, `default_interval_km`, `difficulty` (1–5), `required_tools` (json array), `required_skills` (json array), `workshop_only` (bool), `est_parts_cost`, `est_workshop_cost`, `est_duration_minutes`.

**Data (`vehicle_service_plans`):** `vehicle`, `service_task` (relation, nullable for custom), `custom_name`, `interval_months`, `interval_km`, `last_done_at`, `last_done_mileage`, `next_due_at`, `next_due_mileage`, `status` (`upcoming` | `due_soon` | `overdue` | `snoozed`), `diy_verdict`, `diy_reason`, `enabled`, `snoozed_until`.

**Acceptance criteria**
- The catalogue ships seeded with ≥ 25 common tasks (engine oil + filter, oil filter, air filter, cabin filter, brake fluid, brake pads front/rear, brake discs, coolant, spark plugs, cambelt/chain inspection, gearbox oil, diff oil, tyre rotation, tyre age check, wiper blades, battery health, A/C service, annual statutory inspection, …) with sane intervals, difficulty and tool lists.
- Adding a vehicle auto-creates plan entries: from the factory schedule returned by the lookup API when available, otherwise from catalogue defaults filtered by fuel type and transmission.
- The user can edit any plan entry's intervals, disable an entry, or add a fully custom task with a name and intervals.
- Editing an interval recomputes `next_due_at` / `next_due_mileage` immediately.
- A vehicle with an EV powertrain does not get oil-change or spark-plug entries.

---

### P0-5 — Service Timeline

The core view: everything coming up across one or all vehicles, ordered by urgency.

**Acceptance criteria**
- `/timeline` lists all enabled, non-snoozed plan entries across all of the user's vehicles, sorted by effective due date ascending, grouped into **Overdue**, **Due now (≤ 30 days)**, **Next 3 months**, **Next 12 months**, **Later**.
- Each row shows: vehicle nickname, task name, due date, due mileage (and km remaining), status badge, DIY verdict badge, and estimated cost.
- Status thresholds: `overdue` when now > due date OR current mileage > due mileage; `due_soon` within 30 days or 1,000 km; otherwise `upcoming`.
- A per-vehicle timeline is available at `/vehicle/:id`, plus a filter by category and by DIY verdict.
- The list updates live via a PocketBase realtime subscription when the scheduler or another device changes a plan entry — verified by an E2E test with two browser contexts.
- An entry can be snoozed for 7/30/90 days; snoozed entries are hidden from the default view, listed under a "Snoozed" toggle, and suppress notifications until `snoozed_until`.

---

### P0-6 — DIY vs Workshop Guidance

Scores each task against the owner's declared experience, so the timeline tells them what to do themselves.

**Data (`diy_profiles`):** `user`, `skill_level` (1 novice … 5 advanced), `owned_tools` (json array: socket set, torque wrench, axle stands, trolley jack, oil drain pan, OBD reader, spring compressor, impact wrench, garage/lift), `has_workspace` (bool: driveway | garage | none), `completed_task_keys` (json, derived from history), `willing_difficulty_ceiling`.

**Scoring rule (deterministic, unit-tested):**
- `workshop_only == true` → **workshop**, always.
- Missing any `required_tools` → **workshop**, reason names the missing tools.
- `has_workspace == none` → **workshop**.
- `difficulty <= skill_level` → **diy_ok**.
- `difficulty == skill_level + 1` → **diy_stretch**.
- `difficulty > skill_level + 1` → **workshop**.
- Bonus: if the user has previously logged this task key as `did_it_myself`, promote one step (workshop → diy_stretch → diy_ok), never past `diy_ok` and never overriding `workshop_only` or missing tools.

**Acceptance criteria**
- A first-run wizard collects skill level, workspace and owned tools; it can be re-opened from `/settings`.
- Every plan entry gets a `diy_verdict` and a human-readable `diy_reason` written by the scorer, recomputed whenever the profile changes.
- Changing skill level 2 → 4 flips at least one task from `workshop` to `diy_ok` in the demo dataset, and this is asserted in a test.
- A `diy_ok` entry's detail view shows required tools, estimated duration, estimated parts cost and the workshop-cost delta ("save ~1 200 kr").
- The scorer is a pure function in `pb_hooks/lib/diyScore.js`, unit-tested against a table of ≥ 15 cases.

---

### P0-7 — Service Logging & History

Recording a completed job, which both fills the logbook and rolls the plan forward.

**Data (`service_history`):** `vehicle`, `service_task` / `custom_name`, `performed_at`, `mileage`, `did_it_myself` (bool), `workshop_name`, `cost`, `currency`, `parts_used` (text), `notes`, `receipts` (multi-file), `plan_entry` (relation).

**Acceptance criteria**
- "Mark as done" from a timeline entry opens a pre-filled log form (task, today's date, current mileage).
- Saving updates the plan entry's `last_done_at` / `last_done_mileage` and computes the next occurrence as `performed_at + interval_months` and `mileage + interval_km`.
- Receipts and scanned service-book pages (PDF/JPG/PNG, ≤ 10 MB each, ≤ 10 files) upload to File Storage and are viewable from history.
- The vehicle page shows a reverse-chronological history with total spend and a DIY-vs-workshop spend split.
- Ad-hoc jobs not on the plan (e.g. "replaced a headlight bulb") can be logged directly.
- History exports to CSV and JSON from the UI.

---

### P0-8 — Service Scheduler (cron + hooks)

The backend engine that keeps the timeline true without user action.

**Acceptance criteria**
- A daily cron job (default 06:00 server time) iterates all enabled plan entries, projects mileage forward from the derived km/day rate, recomputes `next_due_at` / `next_due_mileage` / `status`, and rescores `diy_verdict`.
- Record-lifecycle hooks recompute affected entries immediately on: vehicle create, mileage reading create, plan entry create/update, service history create, and DIY profile update.
- Recomputation is idempotent — running the cron twice produces byte-identical plan records.
- Failures on a single vehicle (e.g. lookup API 500) are logged and do not abort the run; the run reports `processed` / `failed` counts to the PocketBase log.
- A `notification_log` collection records `(user, plan_entry, channel, due_key, sent_at)` and dedupes so no reminder fires twice for the same due event.

---

### P0-9 — Notifications (Push + Email)

Getting the owner's attention when something is actually due.

**Data (`push_subscriptions`):** `user`, `endpoint`, `p256dh`, `auth`, `user_agent`, `created_at`.
**Data (`notification_prefs`):** `user`, `email_enabled`, `push_enabled`, `lead_time_days` (default 14), `quiet_until`.

**Acceptance criteria**
- The Settings page requests Web Push permission, registers the Service Worker, and stores the subscription; declining is handled without an error state.
- After the daily run, any entry entering `due_soon` (within `lead_time_days`) or `overdue` produces one push and one email per enabled channel, deduped via `notification_log`.
- Push notifications deep-link to the relevant `/vehicle/:id` timeline entry when clicked.
- Emails are HTML + plaintext, list every due task for the vehicle in one message (batched per vehicle, not per task), and contain a one-click unsubscribe honoring `notification_prefs`.
- A 410/404 response from the push service marks the subscription stale and deletes it.
- Users can disable email, push, or both, and set a lead time of 0–60 days.

---

### P1-1 — Cost & Planning View

**Acceptance criteria**
- A view shows projected spend for the next 12 months per vehicle and in total, split into DIY parts cost vs workshop cost.
- The view highlights the saving from doing all `diy_ok` tasks yourself.
- Costs default to catalogue estimates and are overridable per plan entry.

### P1-2 — Offline-capable PWA

**Acceptance criteria**
- The app is installable (manifest, icons, standalone display) and passes a Lighthouse PWA audit.
- Garage and timeline views render from cache when offline, with an "offline — last updated X" banner.
- Mutations attempted offline surface a clear "you're offline" error rather than silently failing (offline write queueing is a non-goal).

### P1-3 — Multi-vehicle Dashboard

**Acceptance criteria**
- The garage view shows, per vehicle card: photo, nickname, current mileage, next due task with date, and a red badge with the overdue count.
- Vehicles with anything overdue sort first.

### P2-1 — Shareable Service Book

**Acceptance criteria**
- A vehicle's full history can be rendered as a printable/PDF service book including receipts.
- An optional read-only share link (unguessable token, revocable) exposes the history without login — useful when selling the car.

---

## Architecture

NikhilBil is a single PocketBase deployment serving a React PWA. There is deliberately no separate application server: all business logic that must be trusted (interval computation, DIY scoring, notification dispatch, VIN lookup) lives in PocketBase JSVM hooks and cron jobs running inside the PocketBase process, and all per-user isolation is enforced by PocketBase collection API rules.

**Elements**

- **Car Owner** *(person)* — A car enthusiast who registers vehicles, records their DIY experience level, views the service timeline and logs completed services.
- **NikhilBil** *(software system — PocketBase + React)* — The car service planning app: tracks each vehicle, builds a timeline of upcoming annual services, notifies when a service is due, and flags which jobs the owner can do themselves based on their DIY experience level.
- **Web App (PWA)** *(container — React, TypeScript, Vite, PocketBase JS SDK, Service Worker)* — React single-page PWA covering garage/vehicle management, the service timeline, DIY-vs-workshop guidance, service logging and notification opt-in. Talks to PocketBase via the JS SDK and subscribes to realtime updates. Built to static assets and served from PocketBase's `pb_public/`.
- **PocketBase Backend** *(container — PocketBase (Go), REST, SSE)* — Provides auth (email/password + OAuth2), the collection REST API and realtime subscriptions for users, vehicles, service plans, service history and DIY skill profiles. Enforces per-user access rules on every collection.
- **Service Scheduler & Notifier** *(container — PocketBase JSVM hooks, cron)* — Hooks and cron jobs that recompute the service timeline from mileage/date intervals, score each task against the owner's DIY experience, and dispatch due/overdue reminders. Runs in-process inside the PocketBase Backend and extends its record lifecycle.
- **Application Database** *(container — SQLite, embedded in PocketBase)* — Holds users, vehicles, the service catalogue, planned/completed services, DIY skill profiles and notification state.
- **File Storage** *(container — PocketBase local filesystem / S3-compatible storage)* — Stores vehicle photos, receipts and scanned service-book documents.
- **Vehicle Data / VIN Lookup API** *(external system — REST/JSON)* — Third-party service resolving a VIN or registration plate into make, model, year, engine and factory maintenance schedule.
- **Email Provider (SMTP)** *(external system — SMTP/API)* — Transactional email for account verification, password reset and service-due reminders.
- **Push Notification Service** *(external system — Web Push / FCM)* — Delivers "service due" notifications to the owner's device.
- **OAuth Identity Provider** *(external system — OAuth2 / OIDC)* — Google/GitHub social sign-in via PocketBase's built-in OAuth2 support.

**Relationships**

| From | Relationship | To |
|---|---|---|
| Car Owner | Plans and tracks car servicing with | NikhilBil |
| NikhilBil | Identifies vehicles and fetches factory schedules from | Vehicle Data / VIN Lookup API |
| NikhilBil | Sends service reminders and account emails via | Email Provider (SMTP) |
| NikhilBil | Sends due-service push notifications via | Push Notification Service |
| NikhilBil | Authenticates users via | OAuth Identity Provider |
| Car Owner | Views service timeline and logs completed services using | Web App (PWA) |
| Web App (PWA) | Reads/writes vehicles, plans and history via REST and realtime subscriptions | PocketBase Backend |
| Web App (PWA) | Displays vehicle photos and receipts from | File Storage |
| PocketBase Backend | Reads/writes application data in | Application Database |
| PocketBase Backend | Stores and serves vehicle photos and receipts in | File Storage |
| PocketBase Backend | Verifies social sign-in tokens with | OAuth Identity Provider |
| Service Scheduler & Notifier | Runs inside and extends record lifecycle of | PocketBase Backend |
| Service Scheduler & Notifier | Reads due dates/mileage and writes computed timeline entries to | Application Database |
| Service Scheduler & Notifier | Looks up VIN/plate details and maintenance intervals from | Vehicle Data / VIN Lookup API |
| Service Scheduler & Notifier | Sends service-due emails via | Email Provider (SMTP) |
| Service Scheduler & Notifier | Pushes service-due notifications via | Push Notification Service |
| Push Notification Service | Delivers service reminders to | Car Owner |

```mermaid
graph TD
    owner["Car Owner<br/><i>[person]</i>"]
    nikhilbil["NikhilBil<br/><i>[software system: PocketBase + React]</i>"]
    webapp["Web App (PWA)<br/><i>[container: React, TypeScript, Vite,<br/>PocketBase JS SDK, Service Worker]</i>"]
    pb["PocketBase Backend<br/><i>[container: PocketBase (Go), REST, SSE]</i>"]
    scheduler["Service Scheduler &amp; Notifier<br/><i>[container: PocketBase JSVM hooks, cron]</i>"]
    db["Application Database<br/><i>[container: SQLite embedded in PocketBase]</i>"]
    files["File Storage<br/><i>[container: PocketBase local FS / S3-compatible]</i>"]
    vin["Vehicle Data / VIN Lookup API<br/><i>[software system: REST/JSON]</i>"]
    smtp["Email Provider (SMTP)<br/><i>[software system: SMTP / API]</i>"]
    push["Push Notification Service<br/><i>[software system: Web Push / FCM]</i>"]
    oauth["OAuth Identity Provider<br/><i>[software system: OAuth2 / OIDC]</i>"]

    owner -->|"Plans and tracks car servicing with"| nikhilbil
    nikhilbil -->|"Identifies vehicles and fetches factory schedules from"| vin
    nikhilbil -->|"Sends service reminders and account emails via"| smtp
    nikhilbil -->|"Sends due-service push notifications via"| push
    nikhilbil -->|"Authenticates users via"| oauth

    owner -->|"Views service timeline and logs completed services using"| webapp
    webapp -->|"Reads/writes vehicles, plans and history via REST and realtime subscriptions"| pb
    webapp -->|"Displays vehicle photos and receipts from"| files

    pb -->|"Reads/writes application data in"| db
    pb -->|"Stores and serves vehicle photos and receipts in"| files
    pb -->|"Verifies social sign-in tokens with"| oauth

    scheduler -->|"Runs inside and extends record lifecycle of"| pb
    scheduler -->|"Reads due dates/mileage and writes computed timeline entries to"| db
    scheduler -->|"Looks up VIN/plate details and maintenance intervals from"| vin
    scheduler -->|"Sends service-due emails via"| smtp
    scheduler -->|"Pushes service-due notifications via"| push

    push -->|"Delivers service reminders to"| owner
```

### Key flows

**Add a vehicle.** Web App submits a VIN/plate to a custom PocketBase route → the Service Scheduler & Notifier calls the Vehicle Data / VIN Lookup API → the resolved spec and factory schedule are written to the Application Database as a `vehicles` record plus seeded `vehicle_service_plans` → the Web App's realtime subscription renders the new car and its timeline.

**Nightly recompute.** The cron job inside the Service Scheduler & Notifier reads every enabled plan entry from the Application Database, projects mileage from the derived km/day rate, updates due date/mileage/status, rescores `diy_verdict` against the owner's `diy_profiles` record, and writes the entries back. PocketBase's realtime layer pushes the changed records to any connected Web App session.

**Reminder dispatch.** After the recompute pass, entries newly in `due_soon` or `overdue` (and not already present in `notification_log` for that due key, and not snoozed) are batched per vehicle; the Service Scheduler & Notifier sends one email via the Email Provider (SMTP) and one message via the Push Notification Service, which delivers it to the Car Owner's device. Each send is recorded in `notification_log` before the next entry is processed, so a crashed run never double-sends.

### Repository layout

```
/pb                    PocketBase deployment
  /pb_migrations       collection schema as JS migrations (source of truth)
  /pb_hooks
    main.pb.js         hook + cron registration
    /lib
      intervals.js     due date/mileage computation (pure)
      diyScore.js      DIY verdict scoring (pure)
      vinLookup.js     Vehicle Data API client + normalisation
      notify.js        push + email dispatch with dedupe
      seed.js          service catalogue seeding
  /pb_public           built SPA assets
/web                   React + Vite + TypeScript app
  /src/lib/pb.ts       PocketBase SDK client + generated types
  /src/features/{auth,garage,vehicle,timeline,history,diy,settings}
  /src/sw.ts           Service Worker: precache + push handler
Dockerfile             builds the SPA, copies it into pb_public, runs PocketBase
```

### Cross-cutting rules

- **Access control.** Every user-owned collection uses list/view/create/update/delete rules of the form `@request.auth.id != "" && owner = @request.auth.id` (or `vehicle.owner = @request.auth.id` for child records). `service_tasks` is world-readable, admin-writable.
- **Secrets.** VIN API key, VAPID keypair and SMTP credentials come from environment variables, never from committed files.
- **Schema as code.** All collections are defined in `pb_migrations` so a clean container boots into a working schema plus a seeded catalogue.
- **Units.** Distances stored in kilometres and currency in minor units with an ISO code; display units are a per-user preference (km/mi).
- **Time.** All timestamps stored UTC; due-date arithmetic performed in the user's timezone so "due today" means the user's today.

## Non-Goals

Explicitly out of scope for version one:

- **Native iOS/Android apps.** The PWA is the only client; no app store distribution.
- **Offline write queueing / full local-first sync.** Offline is read-only from cache; mutations require connectivity.
- **Multi-user or shared garages.** No families, clubs, fleets, workshop accounts, or sharing a vehicle between two logins. One owner per vehicle. (The P2 read-only share link is a token, not an account.)
- **OBD-II / telematics integration.** No dongles, no automatic mileage from the car, no live fault codes. Mileage is entered by hand.
- **Parts ordering, price lookup or workshop booking.** No affiliate links, no supplier catalogues, no appointment scheduling with real garages.
- **Repair diagnostics or how-to content.** NikhilBil says *whether* a job is DIY-able for you; it does not host repair guides, torque specs or video walkthroughs (it may deep-link out).
- **Fuel logging, MPG tracking, expense accounting beyond service cost.** Not a fuel or finance app.
- **Insurance, road tax, warranty or leasing management.** Statutory inspection is modelled as a service task; nothing else regulatory is tracked.
- **Motorcycles, boats, RVs and commercial fleets.** Cars only for v1.
- **Payments, subscriptions or billing.** Self-hosted / free.
- **AI-generated service recommendations.** All scheduling and DIY scoring is deterministic, rule-based and auditable — no LLM in the scheduling path.
- **Multi-language UI.** English only; strings kept in one place so i18n stays cheap later.

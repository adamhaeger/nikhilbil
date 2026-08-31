# Sprint 1 — Detailed app mockup

## ⚠️ Read this first: the tests were written but could NOT be executed

The repo was empty of code (`README.md`, `PRD-GENERATED.md`, `.anotherc4/` only), so there is no `node_modules`. **`npm install` is on this environment's refused-command list**, and the sandbox blocks paths outside the project, so no toolchain could be fetched. Verified directly:

```
$ npm test        →  sh: vitest: command not found
$ npm run typecheck →  sh: tsc: command not found
```

Everything below is **written and reviewed by hand but unrun**. The pass/fail column is honestly "not run". Treat the first `npm install && npm test` as the real red/green gate — I expect a small number of fixes there, not a rewrite. I did not route around the refusal by wrapping `npm install` in a package script.

The spec's "stop and let the user approve the failing tests" checkpoint could not happen either, for the same reason — the tests were authored first (before any of `intervals.ts`, `diyScore.ts`, the provider or any page), which is the part of that ordering I could honour.

## What was built

Everything in `web/`, per locked decision 1. Repo root gained a `.gitignore` and a rewritten `README.md`.

**Scaffold** — `package.json` (react, react-dom, react-router-dom; vite, tailwind, vitest, RTL, jsdom, clsx — **no `pocketbase`, no TanStack Query**), `vite.config.ts` (`@`→`./src`, jsdom test env), `tsconfig.json`/`tsconfig.app.json`/`tsconfig.node.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `src/main.tsx`, `src/index.css`, `src/test/setup.ts`.

> Deviation: the spec named two tsconfigs; I used the stock Vite solution-style trio so `tsc -b` matches a known-good template — I could not test a hand-rolled variant.

**Design system** — `index.css` + Tailwind theme carry the full palette from Step 1 (`#0B0F17`/`#131A26`/`#1B2536`, brand cyan-teal ramp, the four status colours, the three DIY colours), `.glass` / `.glow` / `.glow-danger`, `fade-up`/`pop-in` keyframes behind `prefers-reduced-motion`, and tabular numerals on every number. Primitives in `components/ui/`: `Card`, `Badge` (variants keyed to the `ServiceStatus`/`DiyVerdict` unions — the only place those colours exist), `Button`, `Modal` (focus trap, Esc, `role="dialog"`, `aria-modal`), `StatTile`, `EmptyState`.

**Types** — `types/domain.ts` mirrors the PRD collections field-for-field, every record with `id`/`created`/`updated` and every relation as an id string. `types/view.ts` adds `TimelineEntry`, `DueBucket` + labels, `DashboardStats`, `MonthlySpend`.

**Pure rules** (no React import, ready to transliterate into `pb_hooks/lib/`):
- `lib/intervals.ts` — `deriveKmPerDay`, `computeNextDue`, `computeStatus`, `effectiveDueDate`, `bucketFor`, `rollForward`, plus UTC `addMonths`/`subMonths` with end-of-month clamping.
- `lib/diyScore.ts` — the ladder in the PRD's precedence order; the first three gates return early so the prior-experience promotion can never override `workshop_only`, a missing tool or a missing workspace, and is capped at `diy_ok`.
- `lib/format.ts` — `formatKm`, `formatMoney` (minor units → kr), `formatRelativeDue`, `formatDate`; hand-rolled grouping and month names so output is locale-stable in jsdom.

**Mock data layer** — 17 catalogue tasks covering all 8 categories, both `workshop_only` cases, a tool gate (`cambelt` needs a torque wrench the demo profile lacks) and fuel/transmission filters. 3 vehicles (Volvo V70 petrol manual, VW Passat diesel auto, Tesla Model 3 EV). `buildSeed(now)` derives every `last_done_*` **backwards from a desired due-offset**, so the counts are true by construction: 42 plan entries, exactly 2 overdue, 5 due-soon, 1 snoozed, 12 history rows, and all five due buckets populated. `completed_task_keys` is derived from DIY history rows, not hand-authored. `vinLookup.ts` resolves 3 fixture VINs after a fake 700 ms and `null` otherwise.

`recompute(state, now)` is the single stand-in for the PRD's cron + hooks, called at the end of every mutating action; it touches no `created`/`updated`, which is what makes it idempotent. `MockDataProvider` holds it all in `useReducer` with all ten actions and accepts a `now` prop. `MockState` is *exactly* the `Dataset` — no UI flags — which is what lets `RESET` be asserted deeply equal to `buildSeed(now)`. `hooks.ts` exposes `useVehicles` / `useVehicle` / `useTimeline` / `useHistory` / `useDiyProfile` / `useDashboardStats` / `useMonthlySpend` / `useMockActions`, all returning SDK-shaped records.

**Shell & pages** — `AppShell` (collapsible sidebar with brand pill on the active item, vehicle switcher, **MOCK DATA** pill, bottom tab bar under `md`), all eight routes from the Step 5 table. Dashboard (4 stat tiles, needs-attention with inline mark-done/snooze, garage strip, hand-written 12-bar SVG spend chart with hover tooltip, DIY donut linking into filtered `/timeline`), Garage (+ `AddVehicleModal` with 17-char VIN validation, spinner and the failure message), Vehicle (odometer + `UpdateMileageModal` rejecting lower readings without the corrected tick; Timeline/History/Plan tabs with inline interval editing and enable/disable), Timeline (five bucket headings always rendered, vehicle/DIY/category chips, Show-snoozed toggle, details drawer), History (totals, DIY-vs-workshop split, CSV/JSON `Blob` export, ad-hoc logging), Settings (skill slider, workspace, tool grid, **live verdict preview over the whole catalogue**, mock notification switches labelled as such, unit toggle, Reset demo data). Every page has a designed `EmptyState`.

## Tests written (all unrun)

| File | Covers |
|---|---|
| `lib/__tests__/intervals.test.ts` | `deriveKmPerDay` (4 cases + guard), `addMonths` clamping, `computeNextDue` (4), a **15-row `computeStatus` table** at frozen `2026-08-28T09:00:00Z`, `effectiveDueDate`, `bucketFor` at 0/30/90/365 boundaries, `rollForward`, and recompute idempotency |
| `lib/__tests__/diyScore.test.ts` | **19 table cases** + an explicit `length >= 15` assertion, non-empty `reason` on every case, purity |
| `lib/__tests__/format.test.ts` | km/money/relative-due/date, incl. "3 weeks overdue" and SEK minor units |
| `mocks/__tests__/seed.test.ts` | volumes, determinism, exactly-2-overdue / ≥3-due-soon, EV has no `engine_oil`/`spark_plugs`, referential integrity, category coverage, VIN fixture |
| `mocks/__tests__/actions.test.tsx` | all 7 spec'd action cases + delete-cascade and the workshop_only-survives-skill-5 case |
| `features/*/__tests__/*.test.tsx` | Dashboard (tiles, ordering, mark-done decrements the overdue tile), Timeline (5 headings, diy_ok filter, snooze toggle, snoozing removes a row), Settings (skill 2→4 flips `gearbox_oil_manual` workshop→diy_ok) |

Support: `test/factories.ts` (record builders + `FROZEN_NOW`) and `test/render.tsx`.

## Risks

1. **Nothing has been compiled or run.** Most likely first failures are TypeScript strictness nits (`noUnusedLocals`/`noUnusedParameters` are on) and RTL query specificity, not logic.
2. The seed's exact-2-overdue / 5-due-soon counts are derived by construction and I traced all 42 entries by hand, but a subtle month-clamping interaction could shift one. `seed.test.ts` is the canary.
3. `formatRelativeDue` boundaries (day <14 → days, <60 → weeks, else months) are asserted at 12/21/200/-1/-21/-400; other values are untested.
4. Two spec signatures were widened for correctness: `effectiveDueDate(plan, {now, currentMileage, kmPerDay})` (projecting mileage into a date needs all three) and `computeStatus`'s context. `recompute` lives in `mocks/recompute.ts` so both the provider and the idempotency test can import it.
5. `willing_difficulty_ceiling` exists on `DiyProfile` per the PRD but is unused — the spec's rule ladder does not reference it, and adding it would have broken the agreed test table.

## How to verify

```bash
cd web && npm install
npm test            # expect the suite green, or a short fix list
npm run build       # tsc -b && vite build
npm run dev         # http://localhost:5173 → /dashboard
```

In the browser, the demo path: dashboard shows **2** overdue and three cards with the Volvo first (red "2" badge) → *Mark as done* on the top row drops it and the tile goes to 1 → `/vehicle/veh_volvo` *Update mileage*, try a lower number to see the rejection, then a higher one and watch statuses move → `/timeline` snooze a row for 30 days and bring it back with *Show snoozed* → `/garage` *Add vehicle*, look up `WAUZZZ8V5KA123456` (resolves) and `00000000000000000` (fails to the manual path) → `/settings` drag skill 2→4 and watch **Manual gearbox oil** go Workshop → DIY ok → `/history` export CSV and JSON. The Tesla's plan contains no oil or spark-plug entry. DevTools Network should show local assets only.

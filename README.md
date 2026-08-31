# NikhilBil

Car maintenance turned into a concrete, forward-looking plan: a timeline of what
each of your cars needs, when, and which jobs are worth doing yourself.

The product definition lives in [`PRD-GENERATED.md`](./PRD-GENERATED.md) and the
C4 model in [`.anotherc4/model.json`](./.anotherc4/model.json).

## Prototype (Sprint 1)

`web/` holds a clickable React prototype of the app — the `Web App (PWA)`
container from the C4 model, and nothing else.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build && npm run preview   # production bundle
npm test                           # unit + component tests (Vitest)
npm run typecheck
```

### All data is mock and in-memory

There is **no backend**. No PocketBase, no database, no API keys, and no network
request to any external host — the VIN lookup is a local fixture behind a fake
700 ms delay, and the vehicle images are CSS gradients rather than hotlinked
photos.

Every record is generated at startup by `web/src/mocks/seed/buildSeed.ts`,
relative to the current date so the demo always shows a realistic mix (2 overdue,
5 due-soon, 1 snoozed). Mutations live in a `useReducer` store, a **MOCK DATA**
pill sits in the top bar of every screen, and **Settings → Reset demo data**
puts the seed back. A page refresh does the same thing.

The read hooks in `web/src/mocks/hooks.ts` return the same record shapes
`pb.collection(…).getFullList()` will return — relations as id strings, records
with `id` / `created` / `updated` — so Sprint 2 reimplements that one file
against the PocketBase SDK without touching any view.

### Routes

| Route | What it is |
|---|---|
| `/` | redirects to `/dashboard` |
| `/dashboard` | overdue / due-soon / projected-spend / potential-saving tiles, "needs attention" list, garage strip, 12-month spend chart, DIY split |
| `/garage` | vehicle grid, add a vehicle (simulated VIN lookup or manual) |
| `/vehicle/:id` | header with odometer + "Update mileage", then Timeline / History / Plan tabs |
| `/timeline` | every vehicle, grouped into the five due buckets, with vehicle / DIY / category filters and a Snoozed toggle |
| `/history` | logbook across all vehicles, DIY-vs-workshop spend split, CSV and JSON export |
| `/settings` | DIY profile (skill, workspace, tools), live verdict preview, mock notification prefs, reset demo data |

### What is real, and what is a picture of a thing

Real, and unit-tested: the interval and status rules from PRD §P0-3/§P0-5
(`web/src/lib/intervals.ts`) and the DIY scorer from §P0-6
(`web/src/lib/diyScore.ts`). Both are pure modules with no React import, mirroring
the `pb_hooks/lib/*.js` names the PRD reserves for them, so Sprint 2 ports them by
transliteration.

Deliberately not built this sprint: PocketBase, migrations, hooks, auth, the real
VIN API, push and email, Docker, and the service worker.

## License

[MIT](./LICENSE) © Adam Haeger

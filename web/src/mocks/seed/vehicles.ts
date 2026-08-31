import type { Vehicle } from '@/types/domain'

const STAMP = '2026-01-01T00:00:00.000Z'

/**
 * The three demo cars. Between them they cover every branch the mockup needs to
 * demonstrate: a high-mileage petrol manual carrying both overdue items, a
 * diesel automatic, and an EV that must never be given oil or spark-plug work
 * (PRD line 135).
 *
 * `photo` points at a local file under /public/demo or is empty; `accent` is a
 * Tailwind gradient used as the placeholder. Nothing is hotlinked.
 */
export const SEED_VEHICLES: Vehicle[] = [
  {
    id: 'veh_volvo',
    created: STAMP,
    updated: STAMP,
    owner: 'user_demo',
    nickname: 'Volvon',
    vin: 'YV1SW6111345678901',
    plate: 'ABC 12X',
    make: 'Volvo',
    model: 'V70 2.4',
    year: 2005,
    engine: '2.4i 140 hk',
    fuel_type: 'petrol',
    transmission: 'manual',
    current_mileage: 268_400,
    mileage_updated_at: STAMP,
    annual_mileage_estimate: 18_000,
    photo: '',
    accent: 'from-sky-500/30 via-slate-700/40 to-slate-900',
    purchased_at: '2018-04-12T00:00:00.000Z',
    notes: 'Daily driver. Rust in the rear arches, otherwise sound.',
    lookup_source: 'demo-fixture',
    lookup_raw: null,
  },
  {
    id: 'veh_passat',
    created: STAMP,
    updated: STAMP,
    owner: 'user_demo',
    nickname: 'Passaten',
    vin: 'WVWZZZ3CZGE123456',
    plate: 'KLM 88Z',
    make: 'Volkswagen',
    model: 'Passat 2.0 TDI',
    year: 2016,
    engine: '2.0 TDI 150 hk',
    fuel_type: 'diesel',
    transmission: 'automatic',
    current_mileage: 142_300,
    mileage_updated_at: STAMP,
    annual_mileage_estimate: 22_000,
    photo: '',
    accent: 'from-emerald-500/25 via-slate-700/40 to-slate-900',
    purchased_at: '2021-09-01T00:00:00.000Z',
    notes: 'Long-distance car. DSG service history from new.',
    lookup_source: 'demo-fixture',
    lookup_raw: null,
  },
  {
    id: 'veh_tesla',
    created: STAMP,
    updated: STAMP,
    owner: 'user_demo',
    nickname: 'Teslan',
    vin: '5YJ3E1EA7MF123456',
    plate: 'EL 4321',
    make: 'Tesla',
    model: 'Model 3 Long Range',
    year: 2021,
    engine: 'Dual motor AWD',
    fuel_type: 'electric',
    transmission: 'automatic',
    current_mileage: 54_800,
    mileage_updated_at: STAMP,
    annual_mileage_estimate: 12_000,
    photo: '',
    accent: 'from-fuchsia-500/25 via-slate-700/40 to-slate-900',
    purchased_at: '2023-02-20T00:00:00.000Z',
    notes: 'No oil, no plugs — the app should never suggest either.',
    lookup_source: 'demo-fixture',
    lookup_raw: null,
  },
]

/** Gradient placeholders offered to newly added vehicles, cycled by index. */
export const ACCENTS = [
  'from-sky-500/30 via-slate-700/40 to-slate-900',
  'from-emerald-500/25 via-slate-700/40 to-slate-900',
  'from-fuchsia-500/25 via-slate-700/40 to-slate-900',
  'from-amber-500/25 via-slate-700/40 to-slate-900',
  'from-rose-500/25 via-slate-700/40 to-slate-900',
]

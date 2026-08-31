import type { Vehicle } from '@/types/domain'

/**
 * Simulated VIN lookup. Sprint 2 replaces this with the real Vehicle Data API
 * call behind a PocketBase route; the signature stays the same.
 *
 * Unknown VINs resolve to `null` on purpose so the PRD's graceful-degradation
 * path — "Couldn't look that up — fill it in manually" (line 100) — is reachable
 * in the mockup.
 */

type VinFixture = Partial<Vehicle> & { make: string; model: string; year: number }

const FIXTURE: Record<string, VinFixture> = {
  WAUZZZ8V5KA123456: {
    make: 'Audi',
    model: 'A3 Sportback 2.0 TDI',
    year: 2019,
    engine: '2.0 TDI 150 hk',
    fuel_type: 'diesel',
    transmission: 'automatic',
    annual_mileage_estimate: 18_000,
    lookup_source: 'demo-vin-fixture',
  },
  WBA8E9105J1234567: {
    make: 'BMW',
    model: '330i xDrive',
    year: 2018,
    engine: '2.0 turbo 252 hk',
    fuel_type: 'petrol',
    transmission: 'automatic',
    annual_mileage_estimate: 14_000,
    lookup_source: 'demo-vin-fixture',
  },
  VF1RJA00X67123456: {
    make: 'Renault',
    model: 'Zoe R135',
    year: 2021,
    engine: 'R135 electric',
    fuel_type: 'electric',
    transmission: 'automatic',
    annual_mileage_estimate: 11_000,
    lookup_source: 'demo-vin-fixture',
  },
}

export const DEMO_VINS = Object.keys(FIXTURE)

export const VIN_LENGTH = 17

export function isValidVin(vin: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/i.test(vin.trim())
}

/** Fakes network latency so the spinner in AddVehicleModal is real. */
export function lookupVin(vin: string, delayMs = 700): Promise<VinFixture | null> {
  const key = vin.trim().toUpperCase()
  return new Promise((resolve) => {
    setTimeout(() => resolve(FIXTURE[key] ?? null), delayMs)
  })
}

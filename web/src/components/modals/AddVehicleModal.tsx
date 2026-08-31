import { useState } from 'react'

import { Field, Select, TextInput } from '@/components/forms/fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useMockActions } from '@/mocks/hooks'
import { DEMO_VINS, VIN_LENGTH, isValidVin, lookupVin } from '@/mocks/seed/vinLookup'
import type { FuelType, Transmission } from '@/types/domain'

type LookupState = 'idle' | 'loading' | 'ok' | 'failed'

/**
 * PRD §P0-2. The VIN lookup here is simulated against a local fixture — no
 * network call is made anywhere in this prototype. An unknown VIN takes the
 * graceful-degradation path from PRD line 100 and every field stays editable
 * either way.
 */
export function AddVehicleModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const actions = useMockActions()

  const [vin, setVin] = useState('')
  const [lookup, setLookup] = useState<LookupState>('idle')
  const [nickname, setNickname] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [engine, setEngine] = useState('')
  const [fuelType, setFuelType] = useState<FuelType>('petrol')
  const [transmission, setTransmission] = useState<Transmission>('manual')
  const [mileage, setMileage] = useState('')
  const [annual, setAnnual] = useState('15000')
  const [error, setError] = useState<string | null>(null)

  const vinValid = isValidVin(vin)

  async function runLookup() {
    if (!vinValid) {
      setLookup('failed')
      return
    }
    setLookup('loading')
    const result = await lookupVin(vin)
    if (!result) {
      setLookup('failed')
      return
    }
    setLookup('ok')
    setMake(result.make)
    setModel(result.model)
    setYear(String(result.year))
    if (result.engine) setEngine(result.engine)
    if (result.fuel_type) setFuelType(result.fuel_type)
    if (result.transmission) setTransmission(result.transmission)
    if (result.annual_mileage_estimate) setAnnual(String(result.annual_mileage_estimate))
    if (!nickname) setNickname(`${result.make} ${result.model}`)
  }

  function submit() {
    if (!make.trim() || !model.trim()) {
      setError('Make and model are required — the rest can wait.')
      return
    }
    actions.addVehicle({
      nickname: nickname.trim() || `${make} ${model}`.trim(),
      make: make.trim(),
      model: model.trim(),
      year: Number(year) || new Date().getFullYear(),
      engine: engine.trim(),
      fuel_type: fuelType,
      transmission,
      current_mileage: Number(mileage) || 0,
      annual_mileage_estimate: Number(annual) || 15_000,
      vin: vin.trim().toUpperCase(),
      lookup_source: lookup === 'ok' ? 'demo-vin-fixture' : 'manual',
    })
    reset()
    onClose()
  }

  function reset() {
    setVin('')
    setLookup('idle')
    setNickname('')
    setMake('')
    setModel('')
    setYear('')
    setEngine('')
    setFuelType('petrol')
    setTransmission('manual')
    setMileage('')
    setAnnual('15000')
    setError(null)
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title="Add a vehicle"
      description="Look it up by VIN, or just fill it in. A service plan is seeded from the catalogue for the fuel type and transmission you pick."
      footer={
        <>
          <Button
            onClick={() => {
              reset()
              onClose()
            }}
          >
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            Add vehicle
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
          <Field
            label={`VIN (${VIN_LENGTH} characters)`}
            hint={`Demo VINs that resolve: ${DEMO_VINS.join(', ')}`}
            error={
              vin.length > 0 && !vinValid
                ? `A VIN is ${VIN_LENGTH} characters, no I, O or Q.`
                : null
            }
          >
            <div className="flex gap-2">
              <TextInput
                value={vin}
                maxLength={VIN_LENGTH}
                placeholder="WAUZZZ8V5KA123456"
                aria-label="VIN"
                onChange={(e) => {
                  setVin(e.target.value.toUpperCase())
                  setLookup('idle')
                }}
              />
              <Button
                variant="primary"
                onClick={runLookup}
                disabled={lookup === 'loading' || !vinValid}
              >
                {lookup === 'loading' ? 'Looking up…' : 'Look up'}
              </Button>
            </div>
          </Field>

          {lookup === 'loading' ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-brand-300" role="status">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
              Contacting the (simulated) vehicle data service…
            </p>
          ) : null}

          {lookup === 'ok' ? (
            <p className="mt-3 text-sm text-diy-diy_ok" role="status">
              Found it — everything below is pre-filled and still editable.
            </p>
          ) : null}

          {lookup === 'failed' ? (
            <p className="mt-3 text-sm text-status-due_soon" role="status">
              Couldn&rsquo;t look that up — fill it in manually.
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nickname">
            <TextInput
              value={nickname}
              placeholder="Volvon"
              onChange={(e) => setNickname(e.target.value)}
            />
          </Field>
          <Field label="Make">
            <TextInput
              value={make}
              aria-label="Make"
              placeholder="Volvo"
              onChange={(e) => setMake(e.target.value)}
            />
          </Field>
          <Field label="Model">
            <TextInput
              value={model}
              aria-label="Model"
              placeholder="V70"
              onChange={(e) => setModel(e.target.value)}
            />
          </Field>
          <Field label="Year">
            <TextInput
              type="number"
              value={year}
              placeholder="2016"
              onChange={(e) => setYear(e.target.value)}
            />
          </Field>
          <Field label="Engine">
            <TextInput
              value={engine}
              placeholder="2.0 TDI 150 hk"
              onChange={(e) => setEngine(e.target.value)}
            />
          </Field>
          <Field label="Fuel type" hint="An EV is never given oil or spark-plug work.">
            <Select
              value={fuelType}
              aria-label="Fuel type"
              onChange={(e) => setFuelType(e.target.value as FuelType)}
            >
              <option value="petrol">Petrol</option>
              <option value="diesel">Diesel</option>
              <option value="hybrid">Hybrid</option>
              <option value="electric">Electric</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Transmission">
            <Select
              value={transmission}
              aria-label="Transmission"
              onChange={(e) => setTransmission(e.target.value as Transmission)}
            >
              <option value="manual">Manual</option>
              <option value="automatic">Automatic</option>
            </Select>
          </Field>
          <Field label="Current mileage (km)">
            <TextInput
              type="number"
              value={mileage}
              aria-label="Current mileage"
              placeholder="142300"
              onChange={(e) => setMileage(e.target.value)}
            />
          </Field>
          <Field label="Annual mileage estimate (km)">
            <TextInput
              type="number"
              value={annual}
              onChange={(e) => setAnnual(e.target.value)}
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-status-overdue">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

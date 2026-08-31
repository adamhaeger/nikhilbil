import { useEffect, useMemo, useState } from 'react'

import { Field, Select, TextInput } from '@/components/forms/fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formatMoney } from '@/lib/format'
import { useMockActions, useMockState, useNow, useVehicles } from '@/mocks/hooks'
import type { TimelineEntry } from '@/types/view'

/**
 * "Mark as done" — PRD line 184: opens pre-filled with the task, today's date
 * and the current mileage. Also handles ad-hoc jobs that are not on the plan
 * (line 188) when no `entry` is passed.
 */
export function LogServiceModal({
  open,
  onClose,
  entry,
  defaultVehicleId,
}: {
  open: boolean
  onClose: () => void
  entry?: TimelineEntry | null
  defaultVehicleId?: string
}) {
  const now = useNow()
  const state = useMockState()
  const vehicles = useVehicles()
  const actions = useMockActions()

  const adHoc = !entry

  const [vehicleId, setVehicleId] = useState(
    entry?.vehicle.id ?? defaultVehicleId ?? vehicles[0]?.id ?? '',
  )
  const [customName, setCustomName] = useState('')
  const [performedAt, setPerformedAt] = useState(now.toISOString().slice(0, 10))
  const [mileage, setMileage] = useState('')
  const [didItMyself, setDidItMyself] = useState(entry ? entry.verdict === 'diy_ok' : true)
  const [cost, setCost] = useState('')
  const [workshopName, setWorkshopName] = useState('')
  const [notes, setNotes] = useState('')

  const vehicle = useMemo(
    () => state.vehicles.find((v) => v.id === vehicleId),
    [state.vehicles, vehicleId],
  )

  // Re-prime the form each time it is opened for a different row.
  useEffect(() => {
    if (!open) return
    const v = entry?.vehicle ?? state.vehicles.find((x) => x.id === (defaultVehicleId ?? ''))
    const chosen = entry?.vehicle.id ?? defaultVehicleId ?? vehicles[0]?.id ?? ''
    setVehicleId(chosen)
    setPerformedAt(now.toISOString().slice(0, 10))
    setMileage(
      String(
        (v ?? state.vehicles.find((x) => x.id === chosen))?.current_mileage ?? 0,
      ),
    )
    const diy = entry ? entry.verdict === 'diy_ok' : true
    setDidItMyself(diy)
    setCost(
      entry ? String(Math.round((diy ? entry.estPartsCost : entry.estWorkshopCost) / 100)) : '',
    )
    setCustomName('')
    setWorkshopName('')
    setNotes('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id])

  const savings =
    entry && didItMyself ? Math.max(entry.estWorkshopCost - entry.estPartsCost, 0) : 0

  function submit() {
    if (!vehicleId) return
    actions.logService({
      vehicleId,
      planId: entry?.plan.id ?? null,
      serviceTaskId: entry?.task?.id ?? null,
      custom_name: adHoc ? customName || 'Ad-hoc service' : '',
      performed_at: new Date(`${performedAt}T09:00:00Z`).toISOString(),
      mileage: Number(mileage) || vehicle?.current_mileage || 0,
      did_it_myself: didItMyself,
      cost: Math.round((Number(cost) || 0) * 100),
      currency: 'SEK',
      workshop_name: didItMyself ? '' : workshopName,
      notes,
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={entry ? `Log “${entry.name}”` : 'Log an ad-hoc service'}
      description={
        entry
          ? `${entry.vehicle.nickname} — the plan rolls forward by ${entry.plan.interval_months ?? '—'} months / ${entry.plan.interval_km ?? '—'} km from what you enter here.`
          : 'Something you did that is not on the plan — a bulb, a wash, a repair.'
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Log service
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {adHoc ? (
          <>
            <Field label="Vehicle">
              <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nickname}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="What did you do?">
              <TextInput
                value={customName}
                placeholder="Replaced a headlight bulb"
                onChange={(e) => setCustomName(e.target.value)}
              />
            </Field>
          </>
        ) : null}

        <Field label="Performed at">
          <TextInput
            type="date"
            value={performedAt}
            onChange={(e) => setPerformedAt(e.target.value)}
          />
        </Field>

        <Field label="Mileage (km)">
          <TextInput
            type="number"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
          />
        </Field>

        <Field label="Who did it?">
          <Select
            value={didItMyself ? 'diy' : 'workshop'}
            onChange={(e) => setDidItMyself(e.target.value === 'diy')}
          >
            <option value="diy">I did it myself</option>
            <option value="workshop">A workshop did it</option>
          </Select>
        </Field>

        <Field
          label="Cost (kr)"
          hint={savings > 0 ? `Doing it yourself saves ~${formatMoney(savings)}` : undefined}
        >
          <TextInput
            type="number"
            inputMode="numeric"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </Field>

        {!didItMyself ? (
          <Field label="Workshop">
            <TextInput
              value={workshopName}
              placeholder="Bilverkstan i Solna"
              onChange={(e) => setWorkshopName(e.target.value)}
            />
          </Field>
        ) : null}

        <div className="sm:col-span-2">
          <Field label="Notes">
            <TextInput
              value={notes}
              placeholder="Parts used, torque figures, anything worth remembering"
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-white/5 px-3 py-2 text-xs text-muted">
        Receipt upload arrives with the backend in a later sprint — this prototype
        keeps everything in memory.
      </p>
    </Modal>
  )
}

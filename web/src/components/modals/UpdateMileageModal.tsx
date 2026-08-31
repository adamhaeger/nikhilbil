import { useEffect, useState } from 'react'

import { Checkbox, Field, TextInput } from '@/components/forms/fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formatKm } from '@/lib/format'
import { useMockActions } from '@/mocks/hooks'
import type { Vehicle } from '@/types/domain'

/**
 * PRD §P0-3. A reading below the current odometer is rejected with a clear
 * error unless "odometer replaced/corrected" is ticked (line 116).
 */
export function UpdateMileageModal({
  open,
  onClose,
  vehicle,
}: {
  open: boolean
  onClose: () => void
  vehicle: Vehicle
}) {
  const actions = useMockActions()
  const [value, setValue] = useState(String(vehicle.current_mileage))
  const [corrected, setCorrected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setValue(String(vehicle.current_mileage))
    setCorrected(false)
    setError(null)
  }, [open, vehicle.current_mileage])

  function submit() {
    const mileage = Number(value)
    if (!Number.isFinite(mileage) || mileage < 0) {
      setError('Enter a mileage in kilometres.')
      return
    }
    if (mileage < vehicle.current_mileage && !corrected) {
      setError(
        `That is lower than the current ${formatKm(vehicle.current_mileage)}. Tick "odometer replaced/corrected" if that is right.`,
      )
      return
    }

    const accepted = actions.updateMileage({ vehicleId: vehicle.id, mileage, corrected })
    if (!accepted) {
      setError('That reading was rejected.')
      return
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Update mileage"
      description={`${vehicle.nickname} — currently ${formatKm(vehicle.current_mileage)}. Mileage-driven due dates recompute immediately.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Save reading
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Odometer (km)" error={error}>
          <TextInput
            type="number"
            inputMode="numeric"
            autoFocus
            aria-label="Odometer reading in kilometres"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError(null)
            }}
          />
        </Field>

        <Checkbox
          label="Odometer replaced/corrected"
          checked={corrected}
          onChange={(e) => {
            setCorrected(e.target.checked)
            setError(null)
          }}
        />
      </div>
    </Modal>
  )
}

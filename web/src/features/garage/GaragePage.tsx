import { useState } from 'react'

import { AddVehicleModal } from '@/components/modals/AddVehicleModal'
import { VehicleCard } from '@/components/VehicleCard'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useOverdueCounts, useTimeline, useVehicles } from '@/mocks/hooks'

export function GaragePage() {
  const vehicles = useVehicles()
  const overdueCounts = useOverdueCounts()
  const timeline = useTimeline()
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Garage</h1>
          <p className="mt-1 text-sm text-muted">
            {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'}. Anything
            overdue sorts first.
          </p>
        </div>
        <Button variant="primary" onClick={() => setAddOpen(true)}>
          Add vehicle
        </Button>
      </header>

      {vehicles.length === 0 ? (
        <EmptyState
          icon="🚗"
          title="Your garage is empty"
          body="Add a car by VIN or by hand. A service plan is seeded from the catalogue for its fuel type and transmission."
          action={
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              Add your first vehicle
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle, index) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              overdueCount={overdueCounts.get(vehicle.id) ?? 0}
              nextDue={timeline.find((e) => e.vehicle.id === vehicle.id)}
              delayIndex={index}
            />
          ))}
        </div>
      )}

      <AddVehicleModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}

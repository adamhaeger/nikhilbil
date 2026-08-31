import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export function NotFound() {
  return (
    <div className="mx-auto max-w-md py-12">
      <EmptyState
        icon="🧭"
        title="Nothing at this address"
        body="That route does not exist in the prototype."
        action={
          <Link to="/dashboard">
            <Button variant="primary">Back to the dashboard</Button>
          </Link>
        }
      />
    </div>
  )
}

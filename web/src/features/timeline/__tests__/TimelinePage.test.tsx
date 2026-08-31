import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { TimelinePage } from '@/features/timeline/TimelinePage'
import { renderWithProviders } from '@/test/render'
import { BUCKET_LABELS, BUCKET_ORDER } from '@/types/view'

const SNOOZED_ROW = 'timeline-row-plan_veh_passat_ac_service'

const rows = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-testid^="timeline-row-"]'))

describe('TimelinePage', () => {
  it('renders all five bucket headings', () => {
    renderWithProviders(<TimelinePage />)

    for (const bucket of BUCKET_ORDER) {
      expect(
        screen.getByRole('heading', { name: BUCKET_LABELS[bucket] }),
      ).toBeInTheDocument()
    }
  })

  it('shows every non-snoozed entry by default and puts overdue ones in the Overdue group', () => {
    const { container } = renderWithProviders(<TimelinePage />)

    expect(rows(container).length).toBeGreaterThan(20)
    expect(screen.getAllByTestId('status-overdue')).toHaveLength(2)
  })

  it('filters down to diy_ok rows only', async () => {
    const user = userEvent.setup()
    const { container } = renderWithProviders(<TimelinePage />)

    await user.click(screen.getByRole('button', { name: 'DIY ok' }))

    const visible = rows(container)
    expect(visible.length).toBeGreaterThan(0)
    for (const row of visible) {
      expect(within(row as HTMLElement).getByText('DIY ok')).toBeInTheDocument()
      expect(within(row as HTMLElement).queryByText('Workshop')).not.toBeInTheDocument()
    }
  })

  it('reveals the snoozed entry only under the Show snoozed toggle', async () => {
    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />)

    expect(screen.queryByTestId(SNOOZED_ROW)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Show snoozed'))

    expect(screen.getByTestId(SNOOZED_ROW)).toBeInTheDocument()
    expect(screen.getByTestId('status-snoozed')).toBeInTheDocument()
  })

  it('snoozing a row removes it from the default list', async () => {
    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />)

    const row = screen.getByTestId('timeline-row-plan_veh_volvo_engine_oil')
    await user.click(within(row).getByRole('button', { name: /^Snooze / }))
    await user.click(within(row).getByRole('button', { name: '30 days' }))

    expect(
      screen.queryByTestId('timeline-row-plan_veh_volvo_engine_oil'),
    ).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Show snoozed'))
    expect(
      screen.getByTestId('timeline-row-plan_veh_volvo_engine_oil'),
    ).toBeInTheDocument()
  })
})

import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { buildSeed } from '@/mocks/seed/buildSeed'
import { FROZEN_NOW } from '@/test/factories'
import { renderWithProviders } from '@/test/render'

const seed = buildSeed(FROZEN_NOW)

describe('DashboardPage', () => {
  it('renders the four stat tiles from the seeded data', () => {
    renderWithProviders(<DashboardPage />)

    expect(screen.getByTestId('stat-overdue')).toHaveTextContent('2')
    expect(screen.getByTestId('stat-due-soon')).toHaveTextContent(
      String(seed.vehicle_service_plans.filter((p) => p.status === 'due_soon').length),
    )
    expect(screen.getByTestId('stat-projected-spend')).toBeInTheDocument()
    expect(screen.getByTestId('stat-saving')).toBeInTheDocument()
  })

  it('lists overdue entries before due-soon ones under "needs attention"', () => {
    renderWithProviders(<DashboardPage />)

    const list = screen.getByTestId('needs-attention')
    const rows = within(list).getAllByRole('listitem')
    expect(rows.length).toBeGreaterThan(0)

    expect(within(rows[0]).getByTestId('status-overdue')).toBeInTheDocument()
    expect(within(rows[1]).getByTestId('status-overdue')).toBeInTheDocument()
    // Everything after the two overdue entries is due_soon.
    expect(within(rows[2]).getByTestId('status-due_soon')).toBeInTheDocument()
  })

  it('renders one card per vehicle with the overdue vehicle first', () => {
    const { container } = renderWithProviders(<DashboardPage />)

    const cards = container.querySelectorAll('[data-testid^="vehicle-card-"]')
    expect(cards).toHaveLength(3)
    expect(cards[0]).toHaveAttribute('data-testid', 'vehicle-card-veh_volvo')
    expect(screen.getByTestId('overdue-badge-veh_volvo')).toHaveTextContent('2')
  })

  it('marks the first row as done, dropping it from the list and the overdue tile', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DashboardPage />)

    const list = screen.getByTestId('needs-attention')
    const firstRow = within(list).getAllByRole('listitem')[0]
    const firstRowTestId = firstRow.getAttribute('data-testid')!

    await user.click(within(firstRow).getByRole('button', { name: /^Mark .* as done$/ }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Log service' }))

    expect(screen.getByTestId('stat-overdue')).toHaveTextContent('1')
    expect(
      within(screen.getByTestId('needs-attention')).queryByTestId(firstRowTestId),
    ).not.toBeInTheDocument()
  })

  it('shows the projected spend chart and the DIY split', () => {
    renderWithProviders(<DashboardPage />)

    expect(screen.getByRole('img', { name: /Projected service spend/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'DIY split' })).toBeInTheDocument()
  })
})

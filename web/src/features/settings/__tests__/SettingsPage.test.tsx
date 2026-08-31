import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { SettingsPage } from '@/features/settings/SettingsPage'
import { renderWithProviders } from '@/test/render'

describe('SettingsPage', () => {
  it('flips a known task from workshop to diy_ok when skill moves 2 -> 4', () => {
    renderWithProviders(<SettingsPage />)

    const slider = screen.getByLabelText('Skill level') as HTMLInputElement
    expect(slider.value).toBe('2')

    // Difficulty 4, every required tool owned — workshop at skill 2.
    expect(screen.getByTestId('diy-verdict-gearbox_oil_manual')).toHaveTextContent(
      'Workshop',
    )

    fireEvent.change(slider, { target: { value: '4' } })

    expect(slider.value).toBe('4')
    expect(screen.getByTestId('diy-verdict-gearbox_oil_manual')).toHaveTextContent(
      'DIY ok',
    )
  })

  it('keeps workshop_only tasks at workshop however high the skill', () => {
    renderWithProviders(<SettingsPage />)

    fireEvent.change(screen.getByLabelText('Skill level'), { target: { value: '5' } })

    expect(screen.getByTestId('diy-verdict-annual_inspection')).toHaveTextContent(
      'Workshop',
    )
    expect(screen.getByTestId('diy-verdict-ac_service')).toHaveTextContent('Workshop')
  })

  it('re-scores a tool-gated task once the tool is ticked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage />)

    // Difficulty 2, but the demo profile has no torque wrench.
    expect(screen.getByTestId('diy-verdict-spark_plugs')).toHaveTextContent('Workshop')

    await user.click(screen.getByLabelText('torque wrench'))

    expect(screen.getByTestId('diy-verdict-spark_plugs')).toHaveTextContent('DIY ok')
  })

  it('sends every task to a workshop when there is no workspace', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage />)

    await user.click(screen.getByLabelText(/^None/))

    expect(screen.getByTestId('diy-verdict-cabin_filter')).toHaveTextContent('Workshop')
  })

  it('labels the notification switches as not yet wired up', () => {
    renderWithProviders(<SettingsPage />)

    expect(screen.getByText(/wired up in a later sprint/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset demo data' })).toBeInTheDocument()
  })
})

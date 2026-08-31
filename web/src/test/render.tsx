import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import { MockDataProvider } from '@/mocks/MockDataProvider'

import { FROZEN_NOW } from './factories'

/**
 * Renders a page inside the same providers `App.tsx` uses, but with a frozen
 * clock and an in-memory router so component tests are deterministic.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', now = FROZEN_NOW, ...options }: { route?: string; now?: Date } & Omit<
    RenderOptions,
    'wrapper'
  > = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MockDataProvider now={now}>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </MockDataProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...options })
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppShell } from '@/components/layout/AppShell'
import { NotFound } from '@/features/NotFound'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { GaragePage } from '@/features/garage/GaragePage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TimelinePage } from '@/features/timeline/TimelinePage'
import { VehiclePage } from '@/features/vehicle/VehiclePage'
import { MockDataProvider } from '@/mocks/MockDataProvider'

export default function App() {
  return (
    <MockDataProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/garage" element={<GaragePage />} />
            <Route path="/vehicle/:id" element={<VehiclePage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </MockDataProvider>
  )
}

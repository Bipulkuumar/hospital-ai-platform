import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { OperationsLayout } from './components/layout/OperationsLayout'
import { HospitalProvider } from './context/HospitalContext'
import { ToastProvider } from './context/ToastContext'
import { LandingPage } from './pages/LandingPage'
import { AICommandCentrePage } from './pages/admin/AICommandCentrePage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdmissionsPage } from './pages/admin/AdmissionsPage'
import { AllocationsPage } from './pages/admin/AllocationsPage'
import { BedsPage } from './pages/admin/BedsPage'
import { DepartmentsPage } from './pages/admin/DepartmentsPage'
import { PatientsPage } from './pages/admin/PatientsPage'
import { ReportsPage } from './pages/admin/ReportsPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { WardsPage } from './pages/admin/WardsPage'
import { AdmissionQueuePage } from './pages/operations/AdmissionQueuePage'
import { AllocationWorkspacePage } from './pages/operations/AllocationWorkspacePage'
import { LiveBedsPage } from './pages/operations/LiveBedsPage'
import { OpsDashboardPage } from './pages/operations/OpsDashboardPage'
import { PatientFlowPage } from './pages/operations/PatientFlowPage'
import { WardOccupancyPage } from './pages/operations/WardOccupancyPage'

export function App() {
  return (
    <ToastProvider>
      <HospitalProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            {/* Admin Portal */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="admissions" element={<AdmissionsPage />} />
              <Route path="departments" element={<DepartmentsPage />} />
              <Route path="wards" element={<WardsPage />} />
              <Route path="beds" element={<BedsPage />} />
              <Route path="allocations" element={<AllocationsPage />} />
              <Route path="ai-command-centre" element={<AICommandCentrePage />} />
              <Route path="reports" element={<ReportsPage mode="admin" />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Operations Portal */}
            <Route path="/operations" element={<OperationsLayout />}>
              <Route index element={<Navigate to="/operations/dashboard" replace />} />
              <Route path="dashboard" element={<OpsDashboardPage />} />
              <Route path="beds" element={<LiveBedsPage />} />
              <Route path="admissions" element={<AdmissionQueuePage />} />
              <Route path="allocations" element={<AllocationWorkspacePage />} />
              <Route path="wards" element={<WardOccupancyPage />} />
              <Route path="patient-flow" element={<PatientFlowPage />} />
              <Route path="reports" element={<ReportsPage mode="operations" />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </HospitalProvider>
    </ToastProvider>
  )
}

export default App

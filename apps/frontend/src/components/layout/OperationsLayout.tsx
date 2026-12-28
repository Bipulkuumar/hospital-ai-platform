import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Repeat2,
} from 'lucide-react'
import { useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useHospital } from '../../context/HospitalContext'
import { AppLayout } from './AppLayout'
import type { SidebarNavItem } from './Sidebar'

const OPS_TITLES: Array<{ match: string; title: string }> = [
  { match: '/operations/dashboard', title: 'Operations Dashboard' },
  { match: '/operations/beds', title: 'Live Bed Overview' },
  { match: '/operations/admissions', title: 'Admission Queue' },
  { match: '/operations/allocations', title: 'Bed Allocation Workspace' },
  { match: '/operations/wards', title: 'Ward Occupancy' },
  { match: '/operations/patient-flow', title: 'Patient Flow Monitoring' },
  { match: '/operations/reports', title: 'Operational Reports' },
]

export function OperationsLayout() {
  const location = useLocation()
  const { pendingCount, hospitalName } = useHospital()

  const navItems: SidebarNavItem[] = useMemo(
    () => [
      { label: 'Ops Dashboard', to: '/operations/dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
      { label: 'Live Bed Overview', to: '/operations/beds', icon: <BedDouble className="w-[18px] h-[18px]" /> },
      {
        label: 'Admission Queue',
        to: '/operations/admissions',
        icon: <ClipboardList className="w-[18px] h-[18px]" />,
        badge: pendingCount,
        badgeTone: 'warning',
      },
      { label: 'Allocation Workspace', to: '/operations/allocations', icon: <Repeat2 className="w-[18px] h-[18px]" /> },
      { label: 'Ward Occupancy', to: '/operations/wards', icon: <Building2 className="w-[18px] h-[18px]" /> },
      { label: 'Patient Flow', to: '/operations/patient-flow', icon: <Activity className="w-[18px] h-[18px]" /> },
      { label: 'Operational Reports', to: '/operations/reports', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    ],
    [pendingCount],
  )

  const current = OPS_TITLES.find((entry) => location.pathname.startsWith(entry.match))
  const pageTitle = current?.title ?? 'Operations Portal'

  return (
    <AppLayout
      portalLabel="Operations Portal"
      portalTag="Live Floor"
      accent="operations"
      navItems={navItems}
      switchPortal={{
        label: 'Admin Portal',
        to: '/admin/dashboard',
        description: 'Config, directory & reports',
      }}
      title={pageTitle}
      breadcrumb={[
        { label: hospitalName, to: '/operations/dashboard' },
        { label: 'Operations', to: '/operations/dashboard' },
        { label: pageTitle },
      ]}
      showSearch={false}
    >
      <Outlet />
    </AppLayout>
  )
}

import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Repeat2,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useHospital } from '../../context/HospitalContext'
import { AppLayout } from './AppLayout'
import type { SidebarNavItem } from './Sidebar'

const ADMIN_TITLES: Array<{ match: string; title: string }> = [
  { match: '/admin/dashboard', title: 'Overview Dashboard' },
  { match: '/admin/patients', title: 'Patient Management' },
  { match: '/admin/admissions', title: 'Admissions Management' },
  { match: '/admin/departments', title: 'Department Management' },
  { match: '/admin/wards', title: 'Wards & Beds Management' },
  { match: '/admin/beds', title: 'Bed Directory' },
  { match: '/admin/allocations', title: 'Bed Allocations' },
  { match: '/admin/ai-command-centre', title: 'AI Command Centre' },
  { match: '/admin/reports', title: 'Reports & Analytics' },
  { match: '/admin/settings', title: 'Hospital Settings' },
]

export function AdminLayout() {
  const location = useLocation()
  const { pendingCount, hospitalName } = useHospital()

  const navItems: SidebarNavItem[] = useMemo(
    () => [
      { label: 'Overview', to: '/admin/dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
      { label: 'Patients', to: '/admin/patients', icon: <Users className="w-[18px] h-[18px]" /> },
      {
        label: 'Admissions',
        to: '/admin/admissions',
        icon: <ClipboardList className="w-[18px] h-[18px]" />,
        badge: pendingCount,
        badgeTone: 'warning',
      },
      { label: 'Departments', to: '/admin/departments', icon: <Building2 className="w-[18px] h-[18px]" /> },
      { label: 'Wards & Beds', to: '/admin/wards', icon: <BedDouble className="w-[18px] h-[18px]" /> },
      { label: 'Bed Directory', to: '/admin/beds', icon: <Activity className="w-[18px] h-[18px]" /> },
      { label: 'Bed Allocations', to: '/admin/allocations', icon: <Repeat2 className="w-[18px] h-[18px]" /> },
      {
        label: 'AI Command Centre',
        to: '/admin/ai-command-centre',
        icon: <Sparkles className="w-[18px] h-[18px]" />,
        badge: 'Preview',
        badgeTone: 'teal',
      },
      { label: 'Reports & Analytics', to: '/admin/reports', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
      { label: 'Hospital Settings', to: '/admin/settings', icon: <Settings className="w-[18px] h-[18px]" /> },
    ],
    [pendingCount],
  )

  const current = ADMIN_TITLES.find((entry) => location.pathname.startsWith(entry.match))
  const pageTitle = current?.title ?? 'Admin Portal'

  return (
    <AppLayout
      portalLabel="Admin Portal"
      accent="admin"
      navItems={navItems}
      switchPortal={{
        label: 'Operations Portal',
        to: '/operations/dashboard',
        description: 'Live floor workspace',
      }}
      title={pageTitle}
      breadcrumb={[
        { label: hospitalName, to: '/admin/dashboard' },
        { label: pageTitle },
      ]}
      showSearch={false}
    >
      <Outlet />
    </AppLayout>
  )
}

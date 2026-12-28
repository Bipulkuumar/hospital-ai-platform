import {
  Activity,
  ArrowRight,
  BedDouble,
  Building2,
  ClipboardList,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { useHospital } from '../context/HospitalContext'

export function LandingPage() {
  const { hospitalName, pendingCount, timeZone } = useHospital()

  return (
    <div className="min-h-screen bg-light-background flex flex-col">
      {/* Header */}
      <header className="bg-light-surface border-b border-light-outline-variant px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-deep-navy flex items-center justify-center shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3V21M3 12H21" stroke="#0D9488" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="12" cy="12" r="3" fill="#FFFFFF" />
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-deep-navy leading-tight">{hospitalName}</p>
              <p className="text-xs text-light-on-surface-variant">Resource Optimization Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge tone="neutral">Timezone: {timeZone}</Badge>
            <Badge tone="warning" dot>
              Authentication Not Enabled
            </Badge>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full flex flex-col gap-8">
          <div className="flex flex-col gap-3 max-w-2xl">
            <Badge tone="teal" dot className="w-fit">
              Dual-Portal Clinical Operations Frontend
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold text-deep-navy tracking-tight leading-tight">
              Choose your workspace to manage hospital operations
            </h1>
            <p className="text-sm sm:text-base text-light-on-surface-variant leading-relaxed">
              Connected directly to the live NestJS REST API for patients, departments, wards, beds,
              admissions, atomic bed allocations, and hospital configuration. AI forecasting and
              agent orchestration remain marked as not connected until the FastAPI AI service is
              extended.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Admin Portal Card */}
            <Link
              to="/admin/dashboard"
              className="group bg-light-surface border border-light-outline-variant hover:border-deep-navy rounded-md p-6 shadow-sm transition-all flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-lg bg-deep-navy text-white flex items-center justify-center">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <Badge tone="info">10 Screens</Badge>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-deep-navy group-hover:text-light-secondary transition-colors">
                    Admin Portal
                  </h2>
                  <p className="text-sm text-light-on-surface-variant mt-1">
                    Executive overview, full CRUD registries for patients, departments, wards, and
                    beds, AI Command Centre preview, analytical reports, and hospital settings.
                  </p>
                </div>
                <ul className="grid grid-cols-2 gap-2 text-xs text-deep-navy">
                  <li className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-teal" /> Overview Dashboard
                  </li>
                  <li className="flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-teal" /> Admissions &amp; Patients
                  </li>
                  <li className="flex items-center gap-1.5">
                    <BedDouble className="w-3.5 h-3.5 text-teal" /> Wards, Beds &amp; Allocations
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal" /> AI Command Centre
                  </li>
                </ul>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant text-sm font-semibold text-deep-navy">
                <span>Open Admin Portal</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* Operations Portal Card */}
            <Link
              to="/operations/dashboard"
              className="group bg-deep-navy text-white border border-deep-navy hover:border-teal rounded-md p-6 shadow-sm transition-all flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-lg bg-teal text-white flex items-center justify-center">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2">
                    {pendingCount !== null && (
                      <Badge tone="warning">{pendingCount} Pending</Badge>
                    )}
                    <Badge tone="teal">7 Screens</Badge>
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Operations Portal</h2>
                  <p className="text-sm text-white/75 mt-1">
                    Action-first floor workspace focused on live bed grids, admission queue triage,
                    atomic bed allocation matching, ward pressure, and patient flow monitoring.
                  </p>
                </div>
                <ul className="grid grid-cols-2 gap-2 text-xs text-white/90">
                  <li className="flex items-center gap-1.5">
                    <BedDouble className="w-3.5 h-3.5 text-teal-300" /> Live Bed Overview
                  </li>
                  <li className="flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-teal-300" /> Admission Queue
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-teal-300" /> Patient Flow Board
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-teal-300" /> Allocation Workspace
                  </li>
                </ul>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-white/15 text-sm font-semibold text-white">
                <span>Open Operations Portal</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>

          <div className="rounded-md bg-soft-blue border border-light-outline-variant p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-deep-navy shrink-0 mt-0.5" />
            <p className="text-xs text-deep-navy leading-relaxed">
              <strong>Security &amp; Prototype Notice:</strong> Role-based authentication is not yet
              implemented in the backend API. Routes are directly accessible for local development
              and testing. Do not enter real patient-identifiable data in non-production
              environments.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

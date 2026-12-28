import { ArrowRight, BedDouble, Building2, ClipboardList, RefreshCw, Sparkles, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/endpoints'
import { DonutChart, VerticalBarChart } from '../../components/charts/SvgCharts'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { KpiCard } from '../../components/ui/KpiCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { DepartmentCapacityPanel } from '../../features/ai-command-centre/DepartmentCapacityPanel'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime, formatRelativeWait } from '../../utils/format'

export function AdminDashboardPage() {
  const { timeZone } = useHospital()
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [overview, bedOccupancy, admissionStats, pending] = await Promise.all([
      dashboardApi.getOverview(signal),
      dashboardApi.getBedOccupancy(signal),
      dashboardApi.getAdmissionStats(signal),
      dashboardApi.getPendingAdmissions({ limit: 8, offset: 0 }, signal),
    ])
    return { overview, bedOccupancy, admissionStats, pending }
  }, [])

  return (
    <>
      <PageHeader
        title="Overview Dashboard"
        subtitle="Real-time hospital capacity, patient registrations, and admission flow from PostgreSQL records."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={reload}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh
            </Button>
            <Link to="/admin/ai-command-centre">
              <Button variant="primary" size="sm" leftIcon={<Sparkles className="w-4 h-4" />}>
                AI Command Centre
              </Button>
            </Link>
          </>
        }
      />

      {loading && <LoadingState label="Loading hospital overview…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          {/* KPI grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Patients"
              value={data.overview.totalPatients}
              subtitle="Registered patient records"
              icon={<Users className="w-4 h-4" />}
            />
            <KpiCard
              label="Departments & Wards"
              value={`${data.overview.totalDepartments} / ${data.overview.totalWards}`}
              subtitle={`${data.overview.totalBeds} total licensed beds`}
              icon={<Building2 className="w-4 h-4" />}
            />
            <KpiCard
              label="Bed Occupancy"
              value={`${data.bedOccupancy.occupancyPercentage}%`}
              subtitle={`${data.overview.occupiedBeds} occupied • ${data.overview.availableBeds} available`}
              icon={<BedDouble className="w-4 h-4" />}
            />
            <KpiCard
              label="Pending Admissions"
              value={data.pending.total}
              subtitle={`${data.overview.admissionsAwaitingBed} awaiting bed • ${data.overview.requestedAdmissions} requested`}
              badge={data.pending.total > 0 ? 'Action Needed' : 'Clear'}
              badgeTone={data.pending.total > 0 ? 'warning' : 'success'}
              icon={<ClipboardList className="w-4 h-4" />}
            />
          </div>

          {/* Secondary metrics strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card padding="sm">
              <p className="text-[11px] font-medium text-light-on-surface-variant">Currently Admitted</p>
              <p className="text-xl font-bold text-deep-navy tabular-nums mt-0.5">
                {data.overview.currentlyAdmittedPatients}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-[11px] font-medium text-light-on-surface-variant">Active Allocations</p>
              <p className="text-xl font-bold text-light-secondary tabular-nums mt-0.5">
                {data.overview.activeBedAllocations}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-[11px] font-medium text-light-on-surface-variant">Cleaning Beds</p>
              <p className="text-xl font-bold text-on-warning-container tabular-nums mt-0.5">
                {data.overview.cleaningBeds}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-[11px] font-medium text-light-on-surface-variant">Maintenance / Blocked</p>
              <p className="text-xl font-bold text-light-error tabular-nums mt-0.5">
                {data.overview.maintenanceBeds + data.overview.blockedBeds}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-[11px] font-medium text-light-on-surface-variant">Total Discharged</p>
              <p className="text-xl font-bold text-success tabular-nums mt-0.5">
                {data.overview.dischargedAdmissions}
              </p>
            </Card>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Card padding="lg" className="lg:col-span-6 flex flex-col gap-5">
              <CardHeader
                title="Bed Availability & Status Breakdown"
                subtitle="Hospital-wide bed status distribution"
                action={
                  <Link
                    to="/admin/beds"
                    className="text-xs font-medium text-light-secondary hover:underline inline-flex items-center gap-1"
                  >
                    Manage Beds <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
              <DonutChart
                centerValue={`${data.bedOccupancy.occupancyPercentage}%`}
                centerLabel="Occupied"
                segments={[
                  { label: 'Occupied', value: data.overview.occupiedBeds, color: '#14243A' },
                  { label: 'Available', value: data.overview.availableBeds, color: '#05875F' },
                  { label: 'Cleaning', value: data.overview.cleaningBeds, color: '#B36205' },
                  { label: 'Maintenance', value: data.overview.maintenanceBeds, color: '#BA1A1A' },
                  { label: 'Blocked', value: data.overview.blockedBeds, color: '#64748B' },
                ]}
              />
            </Card>

            <Card padding="lg" className="lg:col-span-6 flex flex-col gap-5">
              <CardHeader
                title="Admissions by Status & Type"
                subtitle={`${data.admissionStats.totalAdmissions} total admission records`}
                action={
                  <Link
                    to="/admin/admissions"
                    className="text-xs font-medium text-light-secondary hover:underline inline-flex items-center gap-1"
                  >
                    View All <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
              <VerticalBarChart
                items={[
                  { label: 'Requested', value: data.admissionStats.byStatus.REQUESTED, color: 'bg-warning' },
                  { label: 'Confirmed', value: data.admissionStats.byStatus.CONFIRMED, color: 'bg-info' },
                  { label: 'Admitted', value: data.admissionStats.byStatus.ADMITTED, color: 'bg-teal' },
                  { label: 'Discharged', value: data.admissionStats.byStatus.DISCHARGED, color: 'bg-success' },
                  { label: 'Cancelled', value: data.admissionStats.byStatus.CANCELLED, color: 'bg-light-outline' },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant">
                <Badge tone="error">Emergency: {data.admissionStats.byType.EMERGENCY}</Badge>
                <Badge tone="info">Elective: {data.admissionStats.byType.ELECTIVE}</Badge>
                <Badge tone="warning">Transfer: {data.admissionStats.byType.TRANSFER}</Badge>
              </div>
            </Card>
          </div>

          {/* Department Capacity + Pending Admissions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5">
              <DepartmentCapacityPanel departments={data.bedOccupancy.byDepartment} />
            </div>

            <Card padding="none" className="lg:col-span-7 flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-deep-navy">
                    Pending Admissions Queue
                  </h3>
                  <p className="text-xs text-light-on-surface-variant">
                    Oldest admissions awaiting confirmation or bed allocation
                  </p>
                </div>
                <Link
                  to="/operations/admissions"
                  className="text-xs font-medium text-light-secondary hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  Open Queue <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.pending.items.length === 0 ? (
                <EmptyState
                  title="No pending admissions"
                  description="All requested admissions are confirmed and have active bed allocations."
                  className="border-0 rounded-none py-10"
                />
              ) : (
                <div className="divide-y divide-light-outline-variant">
                  {data.pending.items.map((item) => (
                    <div
                      key={item.admissionId}
                      className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-light-surface-container-low/60"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-deep-navy truncate">
                            {item.patientName}
                          </span>
                          <span className="font-mono text-xs text-light-on-surface-variant">
                            {item.patientNumber}
                          </span>
                          <StatusBadge status={item.admissionType} dot={false} />
                        </div>
                        <p className="text-xs text-light-on-surface-variant mt-0.5">
                          {item.departmentName} • Requested {formatDateTime(item.admissionDate, timeZone)} (waiting {formatRelativeWait(item.admissionDate)})
                        </p>
                      </div>
                      <StatusBadge status={item.queueCategory} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  )
}

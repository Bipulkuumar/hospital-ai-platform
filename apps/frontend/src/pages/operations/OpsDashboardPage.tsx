import { ArrowRight, BedDouble, ClipboardList, RefreshCw, Repeat2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/endpoints'
import { StackedStatusBar } from '../../components/charts/SvgCharts'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { KpiCard } from '../../components/ui/KpiCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { useAsync } from '../../hooks/useAsync'
import { formatRelativeWait, getOccupancyPressure } from '../../utils/format'

export function OpsDashboardPage() {
  const { hospitalName } = useHospital()
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [overview, bedOccupancy, wardOccupancy, pending] = await Promise.all([
      dashboardApi.getOverview(signal),
      dashboardApi.getBedOccupancy(signal),
      dashboardApi.getWardOccupancy(signal),
      dashboardApi.getPendingAdmissions({ limit: 8, offset: 0 }, signal),
    ])
    return { overview, bedOccupancy, wardOccupancy, pending }
  }, [])

  const highPressureWards = (data?.wardOccupancy.byWard ?? [])
    .filter((w) => w.totalBeds > 0)
    .sort((a, b) => b.occupancyPercentage - a.occupancyPercentage)
    .slice(0, 5)

  return (
    <>
      <PageHeader
        title="Operations Dashboard"
        subtitle={`Action-first floor view for ${hospitalName}. Prioritizing bed availability, pending triage, and turnover.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Link to="/operations/allocations">
              <Button variant="secondary" size="sm" leftIcon={<Repeat2 className="w-4 h-4" />}>
                Allocate Bed
              </Button>
            </Link>
          </>
        }
      />

      {/* Quick Action Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/operations/admissions"
          className="rounded-md bg-deep-navy text-white p-4 flex items-center justify-between gap-3 hover:bg-deep-navy/90 transition-colors"
        >
          <div className="flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-teal-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Admission Queue</p>
              <p className="text-xs text-white/70">Confirm or admit waiting patients</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
        <Link
          to="/operations/beds"
          className="rounded-md bg-light-secondary text-white p-4 flex items-center justify-between gap-3 hover:bg-light-secondary/90 transition-colors"
        >
          <div className="flex items-center gap-3">
            <BedDouble className="w-5 h-5 text-white shrink-0" />
            <div>
              <p className="text-sm font-semibold">Live Bed Overview</p>
              <p className="text-xs text-white/80">Flip cleaning &amp; blocked statuses</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
        <Link
          to="/operations/allocations"
          className="rounded-md bg-light-surface border border-light-outline-variant text-deep-navy p-4 flex items-center justify-between gap-3 hover:bg-soft-blue transition-colors"
        >
          <div className="flex items-center gap-3">
            <Repeat2 className="w-5 h-5 text-light-secondary shrink-0" />
            <div>
              <p className="text-sm font-semibold">Allocation Workspace</p>
              <p className="text-xs text-light-on-surface-variant">Match beds atomically</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      {loading && <LoadingState label="Loading floor operations…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Available Beds"
              value={data.overview.availableBeds}
              subtitle={`of ${data.overview.totalBeds} total`}
              badge="Ready"
              badgeTone="success"
            />
            <KpiCard
              label="Needs Cleaning"
              value={data.overview.cleaningBeds}
              subtitle="Turnover queue"
              badge={data.overview.cleaningBeds > 0 ? 'Turnover' : 'Clear'}
              badgeTone={data.overview.cleaningBeds > 0 ? 'warning' : 'neutral'}
            />
            <KpiCard
              label="Awaiting Bed"
              value={data.overview.admissionsAwaitingBed}
              subtitle={`${data.overview.requestedAdmissions} awaiting confirmation`}
              badge={data.overview.admissionsAwaitingBed > 0 ? 'Urgent' : 'Clear'}
              badgeTone={data.overview.admissionsAwaitingBed > 0 ? 'error' : 'success'}
            />
            <KpiCard
              label="Overall Occupancy"
              value={`${data.bedOccupancy.occupancyPercentage}%`}
              subtitle={`${data.overview.activeBedAllocations} active allocations`}
              tone="soft"
            />
          </div>

          <Card padding="lg">
            <CardHeader title="Hospital Bed Readiness Strip" subtitle="Real-time status proportion across all beds" className="mb-4" />
            <StackedStatusBar
              segments={[
                { label: 'Available', value: data.overview.availableBeds, colorClass: 'bg-success' },
                { label: 'Occupied', value: data.overview.occupiedBeds, colorClass: 'bg-deep-navy' },
                { label: 'Cleaning', value: data.overview.cleaningBeds, colorClass: 'bg-warning' },
                { label: 'Maintenance', value: data.overview.maintenanceBeds, colorClass: 'bg-light-error' },
                { label: 'Blocked', value: data.overview.blockedBeds, colorClass: 'bg-light-outline' },
              ]}
            />
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Oldest waiting admissions */}
            <Card padding="none" className="lg:col-span-7 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-deep-navy">Priority Pending Admissions</h3>
                  <p className="text-xs text-light-on-surface-variant">
                    {data.pending.countsByCategory.admittedAwaitingBed} admitted no bed •{' '}
                    {data.pending.countsByCategory.confirmedAwaitingBed} confirmed no bed •{' '}
                    {data.pending.countsByCategory.requestedAwaitingConfirmation} requested
                  </p>
                </div>
                <Link to="/operations/admissions" className="text-xs font-medium text-light-secondary hover:underline">
                  Full Queue
                </Link>
              </div>
              {data.pending.items.length === 0 ? (
                <EmptyState title="Queue is clear" description="No admissions are currently waiting." className="border-0 py-10" />
              ) : (
                <div className="divide-y divide-light-outline-variant">
                  {data.pending.items.map((item) => (
                    <div key={item.admissionId} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-deep-navy">{item.patientName}</span>
                          <StatusBadge status={item.admissionType} dot={false} />
                          <span className="text-[11px] font-mono text-on-warning-container">
                            Wait {formatRelativeWait(item.admissionDate)}
                          </span>
                        </div>
                        <p className="text-xs text-light-on-surface-variant">{item.departmentName}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={item.queueCategory} />
                        {item.queueCategory !== 'REQUESTED_AWAITING_CONFIRMATION' && (
                          <Link to={`/operations/allocations?admissionId=${encodeURIComponent(item.admissionId)}`}>
                            <Button variant="secondary" size="sm">Assign</Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Highest occupancy wards */}
            <Card padding="lg" className="lg:col-span-5 flex flex-col gap-4">
              <CardHeader
                title="Highest Pressure Wards"
                subtitle="Top 5 wards by occupancy %"
                action={
                  <Link to="/operations/wards" className="text-xs font-medium text-light-secondary hover:underline">
                    All Wards
                  </Link>
                }
              />
              {highPressureWards.length === 0 ? (
                <p className="text-xs text-light-on-surface-variant py-6 text-center">No wards with beds yet.</p>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {highPressureWards.map((w) => {
                    const p = getOccupancyPressure(w.occupancyPercentage)
                    return (
                      <div key={w.wardId} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-deep-navy truncate">
                            {w.wardName} <span className="font-normal text-light-on-surface-variant">• {w.departmentName}</span>
                          </span>
                          <Badge tone={p.level === 'high' ? 'warning' : p.level === 'moderate' ? 'navy' : 'teal'}>
                            {w.occupancyPercentage}%
                          </Badge>
                        </div>
                        <ProgressBar value={w.occupancyPercentage} />
                        <p className="text-[11px] text-light-on-surface-variant tabular-nums">
                          {w.availableBeds} free • {w.occupiedBeds} occupied • {w.cleaningBeds} cleaning
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  )
}

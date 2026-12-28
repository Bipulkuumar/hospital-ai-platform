import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../../api/client'
import { admissionsApi, dashboardApi } from '../../api/endpoints'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { KpiCard } from '../../components/ui/KpiCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { SearchInput } from '../../components/ui/SearchInput'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { AdmissionStatus, type PendingAdmissionCategory } from '../../types/api'
import { formatDateTime, formatRelativeWait } from '../../utils/format'

export function AdmissionQueuePage() {
  const { timeZone, refreshMeta } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(
    (signal) => dashboardApi.getPendingAdmissions({ limit: 100, offset: 0 }, signal),
    [],
  )

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PendingAdmissionCategory>('ALL')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.items ?? []).filter((item) => {
      if (categoryFilter !== 'ALL' && item.queueCategory !== categoryFilter) return false
      if (!q) return true
      return (
        item.patientName.toLowerCase().includes(q) ||
        item.patientNumber.toLowerCase().includes(q) ||
        item.departmentName.toLowerCase().includes(q)
      )
    })
  }, [data?.items, categoryFilter, search])

  const quickTransition = async (admissionId: string, status: AdmissionStatus, label: string) => {
    setBusyId(admissionId)
    try {
      await admissionsApi.update(admissionId, { status })
      toast.success('Admission updated', label)
      reload()
      refreshMeta()
    } catch (err) {
      toast.error('Transition failed', getErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Admission Queue"
        subtitle="Operational triage queue ordered oldest-first from GET /dashboard/pending-admissions."
        actions={
          <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />

      {loading && <LoadingState label="Loading pending admission queue…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() =>
                setCategoryFilter((c) =>
                  c === 'REQUESTED_AWAITING_CONFIRMATION' ? 'ALL' : 'REQUESTED_AWAITING_CONFIRMATION',
                )
              }
              className="text-left"
            >
              <KpiCard
                label="Awaiting Confirmation"
                value={data.countsByCategory.requestedAwaitingConfirmation}
                subtitle="Status: REQUESTED"
                badge="Click to filter"
                badgeTone={categoryFilter === 'REQUESTED_AWAITING_CONFIRMATION' ? 'navy' : 'warning'}
              />
            </button>
            <button
              type="button"
              onClick={() =>
                setCategoryFilter((c) =>
                  c === 'CONFIRMED_AWAITING_BED' ? 'ALL' : 'CONFIRMED_AWAITING_BED',
                )
              }
              className="text-left"
            >
              <KpiCard
                label="Confirmed • No Bed"
                value={data.countsByCategory.confirmedAwaitingBed}
                subtitle="Ready for bed allocation"
                badge="Click to filter"
                badgeTone={categoryFilter === 'CONFIRMED_AWAITING_BED' ? 'navy' : 'info'}
              />
            </button>
            <button
              type="button"
              onClick={() =>
                setCategoryFilter((c) =>
                  c === 'ADMITTED_AWAITING_BED' ? 'ALL' : 'ADMITTED_AWAITING_BED',
                )
              }
              className="text-left"
            >
              <KpiCard
                label="Admitted • No Bed"
                value={data.countsByCategory.admittedAwaitingBed}
                subtitle="Urgent bed placement"
                badge="Click to filter"
                badgeTone={categoryFilter === 'ADMITTED_AWAITING_BED' ? 'navy' : 'error'}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search patient, ID, or department…" className="w-full sm:w-80" />
            {categoryFilter !== 'ALL' && (
              <Button variant="ghost" size="sm" onClick={() => setCategoryFilter('ALL')}>
                Clear Category Filter
              </Button>
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No items in queue" description="All matching admissions have progressed or received beds." />
          ) : (
            <div className="flex flex-col gap-3">
              {filtered.map((item) => (
                <Card key={item.admissionId} padding="md" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={item.queueCategory} />
                      <StatusBadge status={item.admissionType} dot={false} />
                      <Badge tone="warning" className="font-mono">
                        Waiting {formatRelativeWait(item.admissionDate)}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-deep-navy truncate">
                      {item.patientName}{' '}
                      <span className="font-mono text-xs font-normal text-light-on-surface-variant">
                        ({item.patientNumber})
                      </span>
                    </h3>
                    <p className="text-xs text-light-on-surface-variant">
                      Department: <strong className="text-deep-navy">{item.departmentName}</strong> • Requested {formatDateTime(item.admissionDate, timeZone)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {item.queueCategory === 'REQUESTED_AWAITING_CONFIRMATION' ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={busyId === item.admissionId}
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() =>
                            void quickTransition(item.admissionId, AdmissionStatus.CONFIRMED, `${item.patientName} confirmed.`)
                          }
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busyId === item.admissionId}
                          onClick={() =>
                            void quickTransition(item.admissionId, AdmissionStatus.ADMITTED, `${item.patientName} admitted.`)
                          }
                        >
                          Mark Admitted
                        </Button>
                      </>
                    ) : (
                      <Link to={`/operations/allocations?admissionId=${encodeURIComponent(item.admissionId)}`}>
                        <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          Allocate Bed
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}

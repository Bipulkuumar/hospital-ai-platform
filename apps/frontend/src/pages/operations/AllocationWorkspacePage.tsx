import { BedDouble, CheckCircle2, RefreshCw, Unlink } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '../../api/client'
import {
  admissionsApi,
  bedAllocationsApi,
  bedsApi,
  departmentsApi,
  patientsApi,
  wardsApi,
} from '../../api/endpoints'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { AdmissionStatus, AllocationStatus, BedStatus, type BedAllocation } from '../../types/api'
import { cn, formatDateTime, formatRelativeWait, getPatientFullName } from '../../utils/format'

export function AllocationWorkspacePage() {
  const [searchParams] = useSearchParams()
  const preselectedId = searchParams.get('admissionId')
  const { timeZone, refreshMeta } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [allocations, admissions, patients, beds, wards, departments] = await Promise.all([
      bedAllocationsApi.list(signal),
      admissionsApi.list(signal),
      patientsApi.list(signal),
      bedsApi.list(signal),
      wardsApi.list(signal),
      departmentsApi.list(signal),
    ])
    return { allocations, admissions, patients, beds, wards, departments }
  }, [])

  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string | null>(preselectedId)
  const [busyBedId, setBusyBedId] = useState<string | null>(null)
  const [releasing, setReleasing] = useState<BedAllocation | null>(null)
  const [releaseBusy, setReleaseBusy] = useState(false)

  const patientMap = useMemo(() => {
    const m = new Map<string, { name: string; number: string }>()
    for (const p of data?.patients ?? []) m.set(p.id, { name: getPatientFullName(p), number: p.patientNumber })
    return m
  }, [data?.patients])

  const deptMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const d of data?.departments ?? []) m.set(d.id, d.name)
    return m
  }, [data?.departments])

  const wardMap = useMemo(() => {
    const m = new Map<string, { name: string; departmentId: string }>()
    for (const w of data?.wards ?? []) m.set(w.id, { name: w.name, departmentId: w.departmentId })
    return m
  }, [data?.wards])

  const bedMap = useMemo(() => {
    const m = new Map<string, { bedNumber: string; bedType: string; wardId: string }>()
    for (const b of data?.beds ?? []) m.set(b.id, b)
    return m
  }, [data?.beds])

  const activeAdmissionIds = useMemo(() => {
    const s = new Set<string>()
    for (const al of data?.allocations ?? []) {
      if (al.status === AllocationStatus.ACTIVE) s.add(al.admissionId)
    }
    return s
  }, [data?.allocations])

  const eligibleAdmissions = useMemo(() => {
    return (data?.admissions ?? [])
      .filter(
        (a) =>
          (a.status === AdmissionStatus.CONFIRMED || a.status === AdmissionStatus.ADMITTED) &&
          !activeAdmissionIds.has(a.id),
      )
      .sort((a, b) => new Date(a.admissionDate).getTime() - new Date(b.admissionDate).getTime())
  }, [data?.admissions, activeAdmissionIds])

  const effectiveAdmissionId = useMemo(() => {
    if (selectedAdmissionId && eligibleAdmissions.some((a) => a.id === selectedAdmissionId)) {
      return selectedAdmissionId
    }
    if (preselectedId && eligibleAdmissions.some((a) => a.id === preselectedId)) {
      return preselectedId
    }
    return eligibleAdmissions[0]?.id ?? null
  }, [eligibleAdmissions, preselectedId, selectedAdmissionId])

  const selectedAdmission =
    eligibleAdmissions.find((a) => a.id === effectiveAdmissionId) ?? null

  const matchingBeds = useMemo(() => {
    if (!selectedAdmission) return []
    return (data?.beds ?? []).filter((b) => {
      if (b.status !== BedStatus.AVAILABLE) return false
      const w = wardMap.get(b.wardId)
      return w?.departmentId === selectedAdmission.departmentId
    })
  }, [selectedAdmission, data?.beds, wardMap])

  const activeAllocations = useMemo(
    () => (data?.allocations ?? []).filter((a) => a.status === AllocationStatus.ACTIVE),
    [data?.allocations],
  )

  const admissionLookup = useMemo(() => {
    const m = new Map<string, { patientId: string; departmentId: string }>()
    for (const a of data?.admissions ?? []) m.set(a.id, a)
    return m
  }, [data?.admissions])

  const handleAssign = async (bedId: string, bedNumber: string) => {
    if (!selectedAdmission) return
    setBusyBedId(bedId)
    try {
      await bedAllocationsApi.allocate({
        admissionId: selectedAdmission.id,
        bedId,
      })
      toast.success('Bed allocated atomically', `Assigned ${bedNumber} to ${patientMap.get(selectedAdmission.patientId)?.name ?? 'patient'}.`)
      reload()
      refreshMeta()
    } catch (err) {
      toast.error('Allocation failed', getErrorMessage(err))
    } finally {
      setBusyBedId(null)
    }
  }

  const handleRelease = async () => {
    if (!releasing) return
    setReleaseBusy(true)
    try {
      await bedAllocationsApi.release(releasing.id)
      toast.success('Bed released', 'Bed returned to AVAILABLE status.')
      setReleasing(null)
      reload()
      refreshMeta()
    } catch (err) {
      toast.error('Release failed', getErrorMessage(err))
      setReleasing(null)
    } finally {
      setReleaseBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Bed Allocation Workspace"
        subtitle="Two-pane operational matcher backed by serializable atomic bed allocation transactions."
        actions={
          <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />

      {loading && <LoadingState label="Loading workspace…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left pane: eligible admissions */}
            <Card padding="none" className="lg:col-span-5 overflow-hidden">
              <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-deep-navy">1. Select Waiting Admission</h3>
                  <p className="text-xs text-light-on-surface-variant">CONFIRMED / ADMITTED without active bed</p>
                </div>
                <Badge tone="warning">{eligibleAdmissions.length}</Badge>
              </div>
              {eligibleAdmissions.length === 0 ? (
                <EmptyState
                  title="All eligible admissions assigned"
                  description="No CONFIRMED or ADMITTED patients are currently waiting for a bed."
                  className="border-0 py-10"
                />
              ) : (
                <div className="divide-y divide-light-outline-variant max-h-[480px] overflow-y-auto">
                  {eligibleAdmissions.map((adm) => {
                    const p = patientMap.get(adm.patientId)
                    const active = adm.id === effectiveAdmissionId
                    return (
                      <button
                        key={adm.id}
                        type="button"
                        onClick={() => setSelectedAdmissionId(adm.id)}
                        className={cn(
                          'w-full text-left px-5 py-3.5 transition-colors flex flex-col gap-1.5',
                          active ? 'bg-soft-blue border-l-4 border-l-teal' : 'hover:bg-light-surface-container-low',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-deep-navy">{p?.name ?? 'Unknown Patient'}</span>
                          <StatusBadge status={adm.admissionType} dot={false} />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant">
                          <span>{deptMap.get(adm.departmentId) ?? '—'} • {adm.status}</span>
                          <span className="font-mono text-on-warning-container">Wait {formatRelativeWait(adm.admissionDate)}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </Card>

            {/* Right pane: matching available beds */}
            <Card padding="lg" className="lg:col-span-7 flex flex-col gap-4">
              <CardHeader
                title="2. Assign Matching Available Bed"
                subtitle={
                  selectedAdmission
                    ? `AVAILABLE beds in ${deptMap.get(selectedAdmission.departmentId) ?? 'department'} (enforced by backend)`
                    : 'Select an admission on the left to inspect matching beds.'
                }
                action={
                  selectedAdmission && (
                    <Badge tone="success">{matchingBeds.length} Available</Badge>
                  )
                }
              />

              {!selectedAdmission ? (
                <EmptyState title="No admission selected" description="Pick an eligible admission from the left pane." className="py-10" />
              ) : matchingBeds.length === 0 ? (
                <EmptyState
                  icon={<BedDouble className="w-5 h-5" />}
                  title={`No AVAILABLE beds in ${deptMap.get(selectedAdmission.departmentId) ?? 'this department'}`}
                  description="Release an active allocation or complete cleaning turnover on a bed in this department."
                  className="py-10"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matchingBeds.map((bed) => (
                    <div
                      key={bed.id}
                      className="rounded-lg border border-success/40 bg-success-container/40 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-base font-bold text-deep-navy">{bed.bedNumber}</p>
                        <p className="text-xs text-light-on-surface-variant truncate">
                          {wardMap.get(bed.wardId)?.name ?? '—'} • {bed.bedType}
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={busyBedId === bed.id}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        onClick={() => void handleAssign(bed.id, bed.bedNumber)}
                      >
                        Assign
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Active allocations quick release */}
          <Card padding="none" className="overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-deep-navy">Active Allocations ({activeAllocations.length})</h3>
                <p className="text-xs text-light-on-surface-variant">Release beds atomically when patients step down or transfer out</p>
              </div>
            </div>
            {activeAllocations.length === 0 ? (
              <p className="text-xs text-light-on-surface-variant p-6 text-center">No active allocations at this time.</p>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {activeAllocations.map((al) => {
                  const adm = admissionLookup.get(al.admissionId)
                  const p = adm ? patientMap.get(adm.patientId) : undefined
                  const bed = bedMap.get(al.bedId)
                  return (
                    <div key={al.id} className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-deep-navy">
                          {p?.name ?? 'Patient'} <span className="font-mono text-xs text-light-secondary">→ {bed?.bedNumber ?? 'Bed'}</span>
                        </p>
                        <p className="text-xs text-light-on-surface-variant">
                          {adm ? deptMap.get(adm.departmentId) : '—'} • Allocated {formatDateTime(al.allocatedAt, timeZone)}
                        </p>
                      </div>
                      <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<Unlink className="w-3.5 h-3.5" />}
                        onClick={() => setReleasing(al)}
                      >
                        Release Bed
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </>
      )}

      <ConfirmDialog
        open={!!releasing}
        title="Release active bed allocation?"
        description="This atomically marks the allocation RELEASED and sets the bed back to AVAILABLE."
        confirmLabel="Release Bed"
        destructive
        loading={releaseBusy}
        onCancel={() => setReleasing(null)}
        onConfirm={() => void handleRelease()}
      />
    </>
  )
}

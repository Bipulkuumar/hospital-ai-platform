import { ArrowRight, RefreshCw } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  admissionsApi,
  bedAllocationsApi,
  bedsApi,
  departmentsApi,
  patientsApi,
} from '../../api/endpoints'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useAsync } from '../../hooks/useAsync'
import { AdmissionStatus, AllocationStatus, type Admission } from '../../types/api'
import { formatRelativeWait, getPatientFullName } from '../../utils/format'

interface FlowColumn {
  key: string
  title: string
  subtitle: string
  tone: 'warning' | 'info' | 'error' | 'teal'
  items: Admission[]
}

export function PatientFlowPage() {
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [admissions, patients, departments, allocations, beds] = await Promise.all([
      admissionsApi.list(signal),
      patientsApi.list(signal),
      departmentsApi.list(signal),
      bedAllocationsApi.list(signal),
      bedsApi.list(signal),
    ])
    return { admissions, patients, departments, allocations, beds }
  }, [])

  const patientMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const p of data?.patients ?? []) m.set(p.id, getPatientFullName(p))
    return m
  }, [data?.patients])

  const deptMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const d of data?.departments ?? []) m.set(d.id, d.name)
    return m
  }, [data?.departments])

  const bedByAdmission = useMemo(() => {
    const bedNum = new Map<string, string>()
    for (const b of data?.beds ?? []) bedNum.set(b.id, b.bedNumber)
    const m = new Map<string, string>()
    for (const al of data?.allocations ?? []) {
      if (al.status === AllocationStatus.ACTIVE) {
        m.set(al.admissionId, bedNum.get(al.bedId) ?? 'Assigned')
      }
    }
    return m
  }, [data?.allocations, data?.beds])

  const columns: FlowColumn[] = useMemo(() => {
    const list = data?.admissions ?? []
    return [
      {
        key: 'requested',
        title: 'Requested',
        subtitle: 'Awaiting confirmation',
        tone: 'warning',
        items: list.filter((a) => a.status === AdmissionStatus.REQUESTED),
      },
      {
        key: 'confirmed',
        title: 'Confirmed • Awaiting Bed',
        subtitle: 'Eligible for allocation',
        tone: 'info',
        items: list.filter(
          (a) => a.status === AdmissionStatus.CONFIRMED && !bedByAdmission.has(a.id),
        ),
      },
      {
        key: 'admittedNoBed',
        title: 'Admitted • No Bed',
        subtitle: 'Immediate placement needed',
        tone: 'error',
        items: list.filter(
          (a) => a.status === AdmissionStatus.ADMITTED && !bedByAdmission.has(a.id),
        ),
      },
      {
        key: 'inBed',
        title: 'In Bed (Active)',
        subtitle: 'Confirmed or admitted with bed',
        tone: 'teal',
        items: list.filter((a) => bedByAdmission.has(a.id)),
      },
    ]
  }, [data?.admissions, bedByAdmission])

  const dischargedCount = (data?.admissions ?? []).filter((a) => a.status === AdmissionStatus.DISCHARGED).length
  const cancelledCount = (data?.admissions ?? []).filter((a) => a.status === AdmissionStatus.CANCELLED).length

  return (
    <>
      <PageHeader
        title="Patient Flow Monitoring"
        subtitle="Real-time lifecycle board constructed from active admissions and bed allocations."
        actions={
          <>
            <Badge tone="warning">AI Surge Forecast: Not Connected</Badge>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
          </>
        }
      />

      {loading && <LoadingState label="Loading patient flow board…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="success">Discharged (Historical): {dischargedCount}</Badge>
            <Badge tone="neutral">Cancelled (Historical): {cancelledCount}</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {columns.map((col) => (
              <Card key={col.key} padding="none" className="overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-deep-navy truncate">{col.title}</h3>
                    <p className="text-[11px] text-light-on-surface-variant">{col.subtitle}</p>
                  </div>
                  <Badge tone={col.tone}>{col.items.length}</Badge>
                </div>

                <div className="p-3 flex flex-col gap-2.5 max-h-[520px] overflow-y-auto">
                  {col.items.length === 0 ? (
                    <p className="text-xs text-light-on-surface-variant text-center py-6">No patients in stage</p>
                  ) : (
                    col.items.map((adm) => {
                      const assignedBed = bedByAdmission.get(adm.id)
                      return (
                        <div
                          key={adm.id}
                          className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-deep-navy truncate">
                              {patientMap.get(adm.patientId) ?? 'Patient'}
                            </p>
                            <StatusBadge status={adm.admissionType} dot={false} />
                          </div>
                          <p className="text-xs text-light-on-surface-variant">
                            {deptMap.get(adm.departmentId) ?? '—'}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-light-outline-variant text-[11px]">
                            <span className="font-mono text-light-on-surface-variant">
                              {assignedBed ? `Bed ${assignedBed}` : `Wait ${formatRelativeWait(adm.admissionDate)}`}
                            </span>
                            {!assignedBed && (
                              <Link
                                to={
                                  adm.status === AdmissionStatus.REQUESTED
                                    ? '/operations/admissions'
                                    : `/operations/allocations?admissionId=${encodeURIComponent(adm.id)}`
                                }
                                className="inline-flex items-center gap-0.5 font-semibold text-light-secondary hover:underline"
                              >
                                Act <ArrowRight className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  )
}

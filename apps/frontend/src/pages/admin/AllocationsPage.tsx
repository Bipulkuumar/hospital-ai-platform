import { Plus, RefreshCw, Unlink } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import {
  admissionsApi,
  bedAllocationsApi,
  bedsApi,
  departmentsApi,
  patientsApi,
  wardsApi,
} from '../../api/endpoints'
import { FormField, SelectInput } from '../../components/forms/FormField'
import { DataTable, type ColumnDef } from '../../components/tables/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FilterPanel } from '../../components/ui/FilterPanel'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { AdmissionStatus, AllocationStatus, BedStatus, type BedAllocation } from '../../types/api'
import { cn, formatDateTime, formatEnumLabel, getPatientFullName, shortId } from '../../utils/format'

export function AllocationsPage() {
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

  const [tab, setTab] = useState<'all' | 'active' | 'history'>('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [allocateOpen, setAllocateOpen] = useState(false)
  const [admissionId, setAdmissionId] = useState('')
  const [bedId, setBedId] = useState('')
  const [allocError, setAllocError] = useState<string | null>(null)
  const [allocating, setAllocating] = useState(false)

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
    const m = new Map<string, { bedNumber: string; bedType: string; wardId: string; status: BedStatus }>()
    for (const b of data?.beds ?? []) m.set(b.id, b)
    return m
  }, [data?.beds])

  const admissionMap = useMemo(() => {
    const m = new Map<string, { id: string; patientId: string; departmentId: string; status: AdmissionStatus }>()
    for (const a of data?.admissions ?? []) m.set(a.id, a)
    return m
  }, [data?.admissions])

  const activeAdmissionIds = useMemo(() => {
    const s = new Set<string>()
    for (const a of data?.allocations ?? []) {
      if (a.status === AllocationStatus.ACTIVE) s.add(a.admissionId)
    }
    return s
  }, [data?.allocations])

  const eligibleAdmissions = useMemo(() => {
    return (data?.admissions ?? []).filter(
      (a) =>
        (a.status === AdmissionStatus.CONFIRMED || a.status === AdmissionStatus.ADMITTED) &&
        !activeAdmissionIds.has(a.id),
    )
  }, [data?.admissions, activeAdmissionIds])

  const selectedAdmission = useMemo(
    () => eligibleAdmissions.find((a) => a.id === admissionId) ?? null,
    [eligibleAdmissions, admissionId],
  )

  const matchingAvailableBeds = useMemo(() => {
    if (!selectedAdmission) return []
    return (data?.beds ?? []).filter((b) => {
      if (b.status !== BedStatus.AVAILABLE) return false
      const w = wardMap.get(b.wardId)
      return w?.departmentId === selectedAdmission.departmentId
    })
  }, [selectedAdmission, data?.beds, wardMap])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.allocations ?? []).filter((al) => {
      if (tab === 'active' && al.status !== AllocationStatus.ACTIVE) return false
      if (tab === 'history' && al.status === AllocationStatus.ACTIVE) return false
      if (statusFilter !== 'ALL' && al.status !== statusFilter) return false
      if (!q) return true
      const bed = bedMap.get(al.bedId)
      const adm = admissionMap.get(al.admissionId)
      const patient = adm ? patientMap.get(adm.patientId) : undefined
      return (
        al.id.toLowerCase().includes(q) ||
        (bed?.bedNumber.toLowerCase().includes(q) ?? false) ||
        (patient?.name.toLowerCase().includes(q) ?? false) ||
        (patient?.number.toLowerCase().includes(q) ?? false)
      )
    })
  }, [data?.allocations, tab, statusFilter, search, bedMap, admissionMap, patientMap])

  const openAllocate = () => {
    const first = eligibleAdmissions[0]
    setAdmissionId(first?.id ?? '')
    setBedId('')
    setAllocError(null)
    setAllocateOpen(true)
  }

  const handleAllocate = async (e: FormEvent) => {
    e.preventDefault()
    if (!admissionId || !bedId) {
      setAllocError('Select an eligible admission and an available bed in the same department.')
      return
    }
    setAllocating(true)
    setAllocError(null)
    try {
      await bedAllocationsApi.allocate({ admissionId, bedId })
      toast.success('Bed allocated atomically', 'Bed marked OCCUPIED and allocation is ACTIVE.')
      setAllocateOpen(false)
      reload()
      refreshMeta()
    } catch (err) {
      setAllocError(getErrorMessage(err))
    } finally {
      setAllocating(false)
    }
  }

  const handleRelease = async () => {
    if (!releasing) return
    setReleaseBusy(true)
    try {
      await bedAllocationsApi.release(releasing.id)
      toast.success('Allocation released', 'Bed returned to AVAILABLE status.')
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

  const activeCount = (data?.allocations ?? []).filter((a) => a.status === AllocationStatus.ACTIVE).length
  const historyCount = (data?.allocations ?? []).length - activeCount

  const columns: ColumnDef<BedAllocation>[] = [
    {
      key: 'id',
      header: 'Allocation',
      render: (al) => <span className="font-mono text-xs text-light-on-surface-variant">{shortId(al.id)}</span>,
    },
    {
      key: 'patient',
      header: 'Patient & Department',
      sortable: true,
      sortValue: (al) => {
        const adm = admissionMap.get(al.admissionId)
        return adm ? (patientMap.get(adm.patientId)?.name ?? '') : ''
      },
      render: (al) => {
        const adm = admissionMap.get(al.admissionId)
        const p = adm ? patientMap.get(adm.patientId) : undefined
        const dept = adm ? deptMap.get(adm.departmentId) : undefined
        return (
          <div>
            <p className="text-sm font-medium text-deep-navy">{p?.name ?? 'Unknown Patient'}</p>
            <p className="text-xs text-light-on-surface-variant">
              {p?.number ?? shortId(al.admissionId)} • {dept ?? '—'}
            </p>
          </div>
        )
      },
    },
    {
      key: 'bed',
      header: 'Bed & Ward',
      sortable: true,
      sortValue: (al) => bedMap.get(al.bedId)?.bedNumber ?? '',
      render: (al) => {
        const bed = bedMap.get(al.bedId)
        const ward = bed ? wardMap.get(bed.wardId) : undefined
        return (
          <div>
            <p className="font-mono text-sm font-semibold text-deep-navy">{bed?.bedNumber ?? shortId(al.bedId)}</p>
            <p className="text-xs text-light-on-surface-variant">{ward?.name ?? '—'} • {bed?.bedType ?? ''}</p>
          </div>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (al) => al.status,
      render: (al) => <StatusBadge status={al.status} />,
    },
    {
      key: 'allocatedAt',
      header: 'Allocated',
      sortable: true,
      sortValue: (al) => al.allocatedAt,
      render: (al) => <span className="text-xs text-deep-navy tabular-nums">{formatDateTime(al.allocatedAt, timeZone)}</span>,
    },
    {
      key: 'releasedAt',
      header: 'Released',
      sortable: true,
      sortValue: (al) => al.releasedAt ?? '',
      render: (al) => <span className="text-xs text-light-on-surface-variant tabular-nums">{formatDateTime(al.releasedAt, timeZone)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (al) =>
        al.status === AllocationStatus.ACTIVE ? (
          <Button
            variant="danger"
            size="sm"
            onClick={() => setReleasing(al)}
            leftIcon={<Unlink className="w-3.5 h-3.5" />}
          >
            Release
          </Button>
        ) : (
          <span className="text-xs text-light-on-surface-variant">—</span>
        ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Bed Allocations"
        subtitle="Manage active bed assignments, inspect historical releases, and execute atomic bed allocations."
        badges={
          data ? (
            <>
              <Badge tone="teal">{activeCount} Active</Badge>
              <Badge tone="neutral">{historyCount} Historical</Badge>
            </>
          ) : undefined
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openAllocate} leftIcon={<Plus className="w-4 h-4" />}>
              Allocate Bed
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2 border-b border-light-outline-variant">
        {(['all', 'active', 'history'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize',
              tab === key
                ? 'border-deep-navy text-deep-navy'
                : 'border-transparent text-light-on-surface-variant hover:text-deep-navy',
            )}
          >
            {key === 'all' ? 'All Records' : key === 'active' ? `Active (${activeCount})` : `History (${historyCount})`}
          </button>
        ))}
      </div>

      <FilterPanel
        hasActiveFilters={search !== '' || statusFilter !== 'ALL'}
        onReset={() => {
          setSearch('')
          setStatusFilter('ALL')
        }}
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search patient, bed number, ID…" className="w-full sm:w-72" />
        <div className="w-full sm:w-44">
          <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
            <option value="ALL">All Statuses</option>
            {Object.values(AllocationStatus).map((s) => (
              <option key={s} value={s}>{formatEnumLabel(s)}</option>
            ))}
          </SelectInput>
        </div>
      </FilterPanel>

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(al) => al.id}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No bed allocations found"
        emptyDescription="Allocate an available bed to an eligible admission to get started."
      />

      <Modal
        open={allocateOpen}
        onClose={() => !allocating && setAllocateOpen(false)}
        title="Allocate Bed to Admission"
        subtitle="Uses backend atomic serializable transaction (department must match)."
        footer={
          <>
            <Button variant="outline" onClick={() => setAllocateOpen(false)} disabled={allocating}>Cancel</Button>
            <Button type="submit" form="allocate-form" variant="secondary" loading={allocating}>
              Allocate Atomically
            </Button>
          </>
        }
      >
        <form id="allocate-form" onSubmit={handleAllocate} className="flex flex-col gap-4">
          {allocError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {allocError}
            </div>
          )}

          {eligibleAdmissions.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant bg-light-surface-container rounded-lg p-3">
              No eligible admissions found. An admission must be <strong>CONFIRMED</strong> or{' '}
              <strong>ADMITTED</strong> without an existing active bed allocation.
            </p>
          ) : (
            <>
              <FormField label="Eligible Admission" htmlFor="alloc-adm" required>
                <SelectInput
                  id="alloc-adm"
                  value={admissionId}
                  onChange={(e) => {
                    setAdmissionId(e.target.value)
                    setBedId('')
                  }}
                >
                  <option value="">Select admission…</option>
                  {eligibleAdmissions.map((adm) => {
                    const p = patientMap.get(adm.patientId)
                    return (
                      <option key={adm.id} value={adm.id}>
                        {p?.name ?? shortId(adm.patientId)} ({p?.number ?? ''}) — {deptMap.get(adm.departmentId)} [{adm.status}]
                      </option>
                    )
                  })}
                </SelectInput>
              </FormField>

              <FormField
                label="Matching Available Bed"
                htmlFor="alloc-bed"
                required
                hint={
                  selectedAdmission
                    ? `Showing AVAILABLE beds in ${deptMap.get(selectedAdmission.departmentId) ?? 'selected department'}`
                    : 'Choose an admission first'
                }
              >
                <SelectInput
                  id="alloc-bed"
                  value={bedId}
                  onChange={(e) => setBedId(e.target.value)}
                  disabled={!selectedAdmission || matchingAvailableBeds.length === 0}
                >
                  <option value="">
                    {selectedAdmission && matchingAvailableBeds.length === 0
                      ? 'No AVAILABLE beds in this department'
                      : 'Select bed…'}
                  </option>
                  {matchingAvailableBeds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bedNumber} ({b.bedType}) — {wardMap.get(b.wardId)?.name ?? ''}
                    </option>
                  ))}
                </SelectInput>
              </FormField>
            </>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!releasing}
        title="Release active bed allocation?"
        description="This atomically marks the allocation RELEASED and sets the occupied bed back to AVAILABLE."
        confirmLabel="Release Bed"
        destructive
        loading={releaseBusy}
        onCancel={() => setReleasing(null)}
        onConfirm={() => void handleRelease()}
      />
    </>
  )
}

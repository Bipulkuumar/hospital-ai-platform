import { Eye, Plus, RefreshCw } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { admissionsApi, dashboardApi, departmentsApi, patientsApi } from '../../api/endpoints'
import { FormField, SelectInput, TextInput } from '../../components/forms/FormField'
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
import {
  ALLOWED_ADMISSION_TRANSITIONS,
  AdmissionStatus,
  AdmissionType,
  type Admission,
} from '../../types/api'
import {
  cn,
  formatDateTime,
  formatEnumLabel,
  formatRelativeWait,
  getPatientFullName,
  shortId,
  toDateTimeLocalValue,
} from '../../utils/format'

export function AdmissionsPage() {
  const { timeZone, refreshMeta } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [admissions, patients, departments, pending] = await Promise.all([
      admissionsApi.list(signal),
      patientsApi.list(signal),
      departmentsApi.list(signal),
      dashboardApi.getPendingAdmissions({ limit: 100, offset: 0 }, signal),
    ])
    return { admissions, patients, departments, pending }
  }, [])

  const [tab, setTab] = useState<'all' | 'pending'>('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('ALL')

  // Create modal
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    patientId: '',
    departmentId: '',
    admissionType: AdmissionType.ELECTIVE as AdmissionType,
    admissionDate: '',
  })
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  // Detail & transition drawer
  const [selected, setSelected] = useState<Admission | null>(null)
  const [nextStatus, setNextStatus] = useState<AdmissionStatus | ''>('')
  const [dischargeDate, setDischargeDate] = useState('')
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState<Admission | null>(null)

  const patientMap = useMemo(() => {
    const map = new Map<string, { name: string; number: string }>()
    for (const p of data?.patients ?? []) {
      map.set(p.id, { name: getPatientFullName(p), number: p.patientNumber })
    }
    return map
  }, [data?.patients])

  const deptMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of data?.departments ?? []) map.set(d.id, d.name)
    return map
  }, [data?.departments])

  const pendingIds = useMemo(() => {
    return new Set((data?.pending.items ?? []).map((i) => i.admissionId))
  }, [data?.pending.items])

  const filtered = useMemo(() => {
    const list = data?.admissions ?? []
    const q = search.trim().toLowerCase()
    return list.filter((adm) => {
      if (tab === 'pending' && !pendingIds.has(adm.id)) return false
      if (statusFilter !== 'ALL' && adm.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && adm.admissionType !== typeFilter) return false
      if (deptFilter !== 'ALL' && adm.departmentId !== deptFilter) return false
      if (!q) return true
      const p = patientMap.get(adm.patientId)
      const dept = deptMap.get(adm.departmentId) ?? ''
      return (
        adm.id.toLowerCase().includes(q) ||
        (p?.name.toLowerCase().includes(q) ?? false) ||
        (p?.number.toLowerCase().includes(q) ?? false) ||
        dept.toLowerCase().includes(q)
      )
    })
  }, [data?.admissions, tab, pendingIds, statusFilter, typeFilter, deptFilter, search, patientMap, deptMap])

  const openCreate = () => {
    setCreateForm({
      patientId: data?.patients[0]?.id ?? '',
      departmentId: data?.departments[0]?.id ?? '',
      admissionType: AdmissionType.EMERGENCY,
      admissionDate: toDateTimeLocalValue(new Date().toISOString()),
    })
    setCreateError(null)
    setCreateOpen(true)
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!createForm.patientId || !createForm.departmentId) {
      setCreateError('Please select both a patient and a department.')
      return
    }
    setCreating(true)
    setCreateError(null)
    try {
      await admissionsApi.create({
        patientId: createForm.patientId,
        departmentId: createForm.departmentId,
        admissionType: createForm.admissionType,
        admissionDate: createForm.admissionDate
          ? new Date(createForm.admissionDate).toISOString()
          : undefined,
      })
      toast.success('Admission created', 'Status set to REQUESTED.')
      setCreateOpen(false)
      reload()
      refreshMeta()
    } catch (err) {
      setCreateError(getErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  const openDetails = (adm: Admission) => {
    setSelected(adm)
    const allowed = ALLOWED_ADMISSION_TRANSITIONS[adm.status]
    setNextStatus(allowed[0] ?? '')
    setDischargeDate(toDateTimeLocalValue(adm.dischargeDate ?? new Date().toISOString()))
    setUpdateError(null)
  }

  const performStatusUpdate = async (adm: Admission, target: AdmissionStatus, dDate?: string) => {
    setUpdating(true)
    setUpdateError(null)
    try {
      const updated = await admissionsApi.update(adm.id, {
        status: target,
        dischargeDate: target === AdmissionStatus.DISCHARGED ? dDate : undefined,
      })
      toast.success('Admission updated', `Transitioned to ${target}.`)
      setSelected(updated)
      const nextAllowed = ALLOWED_ADMISSION_TRANSITIONS[updated.status]
      setNextStatus(nextAllowed[0] ?? '')
      setConfirmCancel(null)
      reload()
      refreshMeta()
    } catch (err) {
      setUpdateError(getErrorMessage(err))
    } finally {
      setUpdating(false)
    }
  }

  const handleTransitionSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selected || !nextStatus) return

    if (nextStatus === AdmissionStatus.CANCELLED) {
      setConfirmCancel(selected)
      return
    }

    if (nextStatus === AdmissionStatus.DISCHARGED) {
      if (!dischargeDate) {
        setUpdateError('A valid discharge date & time is required to discharge an admission.')
        return
      }
      const parsed = new Date(dischargeDate)
      if (Number.isNaN(parsed.getTime())) {
        setUpdateError('Discharge date is invalid.')
        return
      }
      if (parsed < new Date(selected.admissionDate)) {
        setUpdateError('Discharge date cannot be earlier than admission date.')
        return
      }
      await performStatusUpdate(selected, nextStatus, parsed.toISOString())
      return
    }

    await performStatusUpdate(selected, nextStatus)
  }

  const columns: ColumnDef<Admission>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (a) => <span className="font-mono text-xs text-light-on-surface-variant">{shortId(a.id)}</span>,
    },
    {
      key: 'patient',
      header: 'Patient',
      sortable: true,
      sortValue: (a) => patientMap.get(a.patientId)?.name ?? '',
      render: (a) => {
        const p = patientMap.get(a.patientId)
        return (
          <div className="min-w-0">
            <p className="text-sm font-medium text-deep-navy truncate">{p?.name ?? 'Unknown Patient'}</p>
            <p className="font-mono text-[11px] text-light-on-surface-variant">{p?.number ?? shortId(a.patientId)}</p>
          </div>
        )
      },
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      sortValue: (a) => deptMap.get(a.departmentId) ?? '',
      render: (a) => <span className="text-sm text-deep-navy">{deptMap.get(a.departmentId) ?? '—'}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      sortable: true,
      sortValue: (a) => a.admissionType,
      render: (a) => <StatusBadge status={a.admissionType} dot={false} />,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (a) => a.status,
      render: (a) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatusBadge status={a.status} />
          {pendingIds.has(a.id) && a.status !== AdmissionStatus.REQUESTED && (
            <Badge tone="warning">No Bed</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'admissionDate',
      header: 'Admitted',
      sortable: true,
      sortValue: (a) => a.admissionDate,
      render: (a) => (
        <div>
          <p className="text-xs text-deep-navy tabular-nums">{formatDateTime(a.admissionDate, timeZone)}</p>
          {pendingIds.has(a.id) && (
            <p className="text-[11px] text-on-warning-container">Waiting {formatRelativeWait(a.admissionDate)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (a) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            openDetails(a)
          }}
          leftIcon={<Eye className="w-3.5 h-3.5" />}
        >
          Manage
        </Button>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Admissions Management"
        subtitle="Create admission requests, review the pending queue, and execute valid status transitions."
        badges={
          data ? (
            <>
              <Badge tone="neutral">{data.admissions.length} Total</Badge>
              <Badge tone="warning">{data.pending.total} Pending</Badge>
            </>
          ) : undefined
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
              New Admission
            </Button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => setTab('all')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            tab === 'all'
              ? 'border-deep-navy text-deep-navy'
              : 'border-transparent text-light-on-surface-variant hover:text-deep-navy',
          )}
        >
          All Admissions {data ? `(${data.admissions.length})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setTab('pending')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            tab === 'pending'
              ? 'border-teal text-deep-navy'
              : 'border-transparent text-light-on-surface-variant hover:text-deep-navy',
          )}
        >
          Pending Queue {data ? `(${data.pending.total})` : ''}
        </button>
      </div>

      <FilterPanel
        hasActiveFilters={
          search !== '' || statusFilter !== 'ALL' || typeFilter !== 'ALL' || deptFilter !== 'ALL'
        }
        onReset={() => {
          setSearch('')
          setStatusFilter('ALL')
          setTypeFilter('ALL')
          setDeptFilter('ALL')
        }}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search patient, ID, or department…"
          className="w-full sm:w-64"
        />
        <div className="w-full sm:w-40">
          <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
            <option value="ALL">All Statuses</option>
            {Object.values(AdmissionStatus).map((s) => (
              <option key={s} value={s}>
                {formatEnumLabel(s)}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="w-full sm:w-40">
          <SelectInput value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter type">
            <option value="ALL">All Types</option>
            {Object.values(AdmissionType).map((t) => (
              <option key={t} value={t}>
                {formatEnumLabel(t)}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="w-full sm:w-48">
          <SelectInput value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter department">
            <option value="ALL">All Departments</option>
            {(data?.departments ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </SelectInput>
        </div>
      </FilterPanel>

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(a) => a.id}
        loading={loading}
        error={error}
        onRetry={reload}
        onRowClick={openDetails}
        emptyTitle="No admissions match"
        emptyDescription="Create a new admission request or adjust your filter selections."
      />

      {/* Create Admission Modal */}
      <Modal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="Create Admission Request"
        subtitle="New admissions start with status REQUESTED."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" form="create-admission-form" variant="primary" loading={creating}>
              Create Admission
            </Button>
          </>
        }
      >
        <form id="create-admission-form" onSubmit={handleCreate} className="flex flex-col gap-4">
          {createError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {createError}
            </div>
          )}

          <FormField label="Patient" htmlFor="adm-patient" required>
            <SelectInput
              id="adm-patient"
              value={createForm.patientId}
              onChange={(e) => setCreateForm((f) => ({ ...f, patientId: e.target.value }))}
            >
              <option value="">Select patient…</option>
              {(data?.patients ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {getPatientFullName(p)} ({p.patientNumber})
                </option>
              ))}
            </SelectInput>
          </FormField>

          <FormField label="Department" htmlFor="adm-dept" required>
            <SelectInput
              id="adm-dept"
              value={createForm.departmentId}
              onChange={(e) => setCreateForm((f) => ({ ...f, departmentId: e.target.value }))}
            >
              <option value="">Select department…</option>
              {(data?.departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectInput>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Admission Type" htmlFor="adm-type" required>
              <SelectInput
                id="adm-type"
                value={createForm.admissionType}
                onChange={(e) => setCreateForm((f) => ({ ...f, admissionType: e.target.value as AdmissionType }))}
              >
                {Object.values(AdmissionType).map((t) => (
                  <option key={t} value={t}>
                    {formatEnumLabel(t)}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Admission Date & Time" htmlFor="adm-date" hint="Defaults to now if empty">
              <TextInput
                id="adm-date"
                type="datetime-local"
                value={createForm.admissionDate}
                onChange={(e) => setCreateForm((f) => ({ ...f, admissionDate: e.target.value }))}
              />
            </FormField>
          </div>
        </form>
      </Modal>

      {/* Details & Status Transition Drawer */}
      <Modal
        open={!!selected}
        onClose={() => !updating && setSelected(null)}
        variant="drawer"
        title="Admission Details"
        subtitle={selected ? `Ref: ${selected.id}` : undefined}
      >
        {selected && (
          <div className="flex flex-col gap-6">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-light-on-surface-variant">Patient</dt>
                <dd className="font-semibold text-deep-navy mt-0.5">
                  {patientMap.get(selected.patientId)?.name ?? 'Unknown'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Department</dt>
                <dd className="text-deep-navy mt-0.5">{deptMap.get(selected.departmentId) ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Status</dt>
                <dd className="mt-1"><StatusBadge status={selected.status} /></dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Admission Type</dt>
                <dd className="mt-1"><StatusBadge status={selected.admissionType} dot={false} /></dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Admission Date</dt>
                <dd className="text-deep-navy mt-0.5">{formatDateTime(selected.admissionDate, timeZone)}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Discharge Date</dt>
                <dd className="text-deep-navy mt-0.5">{formatDateTime(selected.dischargeDate, timeZone)}</dd>
              </div>
            </dl>

            <div className="border-t border-light-outline-variant pt-4">
              <h3 className="text-sm font-semibold text-deep-navy mb-2">Status Transition</h3>
              {ALLOWED_ADMISSION_TRANSITIONS[selected.status].length === 0 ? (
                <p className="text-xs text-light-on-surface-variant bg-light-surface-container rounded-lg p-3">
                  This admission is in a terminal state (<strong>{selected.status}</strong>) and cannot be modified further.
                </p>
              ) : (
                <form onSubmit={handleTransitionSubmit} className="flex flex-col gap-4">
                  {updateError && (
                    <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
                      {updateError}
                    </div>
                  )}

                  <FormField label="Next Status" htmlFor="next-status" required>
                    <SelectInput
                      id="next-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as AdmissionStatus)}
                    >
                      {ALLOWED_ADMISSION_TRANSITIONS[selected.status].map((st) => (
                        <option key={st} value={st}>
                          {formatEnumLabel(st)}
                        </option>
                      ))}
                    </SelectInput>
                  </FormField>

                  {nextStatus === AdmissionStatus.DISCHARGED && (
                    <FormField
                      label="Discharge Date & Time"
                      htmlFor="discharge-date"
                      required
                      hint="Must be on or after the admission date. Active bed allocations are released automatically."
                    >
                      <TextInput
                        id="discharge-date"
                        type="datetime-local"
                        value={dischargeDate}
                        onChange={(e) => setDischargeDate(e.target.value)}
                      />
                    </FormField>
                  )}

                  <Button type="submit" variant={nextStatus === AdmissionStatus.CANCELLED ? 'danger' : 'primary'} loading={updating}>
                    {nextStatus === AdmissionStatus.CANCELLED
                      ? 'Cancel Admission'
                      : `Update Status to ${nextStatus ? formatEnumLabel(nextStatus) : ''}`}
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmCancel}
        title="Cancel this admission?"
        description="Cancelling is a terminal action and will automatically release any active bed allocation back to AVAILABLE."
        confirmLabel="Cancel Admission"
        destructive
        loading={updating}
        onCancel={() => setConfirmCancel(null)}
        onConfirm={() => {
          if (confirmCancel) {
            void performStatusUpdate(confirmCancel, AdmissionStatus.CANCELLED)
          }
        }}
      />
    </>
  )
}

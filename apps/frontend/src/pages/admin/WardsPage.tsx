import { BedDouble, Eye, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { bedsApi, dashboardApi, departmentsApi, wardsApi } from '../../api/endpoints'
import { FormField, SelectInput, TextInput } from '../../components/forms/FormField'
import { DataTable, type ColumnDef } from '../../components/tables/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FilterPanel } from '../../components/ui/FilterPanel'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { BedStatus, type Ward, type WardBedOccupancy } from '../../types/api'

export function WardsPage() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [wards, departments, beds, wardOccupancy] = await Promise.all([
      wardsApi.list(signal),
      departmentsApi.list(signal),
      bedsApi.list(signal),
      dashboardApi.getWardOccupancy(signal),
    ])
    return { wards, departments, beds, wardOccupancy }
  }, [])

  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Ward | null>(null)
  const [name, setName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [detailWard, setDetailWard] = useState<Ward | null>(null)
  const [quickBedOpen, setQuickBedOpen] = useState(false)
  const [bedNumber, setBedNumber] = useState('')
  const [bedType, setBedType] = useState('GENERAL')
  const [bedStatus, setBedStatus] = useState<BedStatus>(BedStatus.AVAILABLE)
  const [bedError, setBedError] = useState<string | null>(null)
  const [savingBed, setSavingBed] = useState(false)

  const [deleting, setDeleting] = useState<Ward | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const deptMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of data?.departments ?? []) map.set(d.id, d.name)
    return map
  }, [data?.departments])

  const occMap = useMemo(() => {
    const map = new Map<string, WardBedOccupancy>()
    for (const w of data?.wardOccupancy.byWard ?? []) map.set(w.wardId, w)
    return map
  }, [data?.wardOccupancy.byWard])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.wards ?? []).filter((w) => {
      if (deptFilter !== 'ALL' && w.departmentId !== deptFilter) return false
      if (!q) return true
      const dept = deptMap.get(w.departmentId) ?? ''
      return w.name.toLowerCase().includes(q) || dept.toLowerCase().includes(q)
    })
  }, [data?.wards, search, deptFilter, deptMap])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setDepartmentId(data?.departments[0]?.id ?? '')
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (w: Ward) => {
    setEditing(w)
    setName(w.name)
    setDepartmentId(w.departmentId)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 100) {
      setFormError('Ward name must be 2–100 characters.')
      return
    }
    if (!departmentId) {
      setFormError('Please select a department.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        await wardsApi.update(editing.id, { name: trimmed, departmentId })
        toast.success('Ward updated', `"${trimmed}" saved.`)
      } else {
        await wardsApi.create({ name: trimmed, departmentId })
        toast.success('Ward created', `"${trimmed}" added.`)
      }
      setFormOpen(false)
      reload()
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleQuickAddBed = async (e: FormEvent) => {
    e.preventDefault()
    if (!detailWard) return
    if (bedNumber.trim().length < 1 || bedNumber.trim().length > 50) {
      setBedError('Bed number must be 1–50 characters.')
      return
    }
    if (bedType.trim().length < 2 || bedType.trim().length > 50) {
      setBedError('Bed type must be 2–50 characters.')
      return
    }
    setSavingBed(true)
    setBedError(null)
    try {
      await bedsApi.create({
        bedNumber: bedNumber.trim(),
        bedType: bedType.trim(),
        wardId: detailWard.id,
        status: bedStatus,
      })
      toast.success('Bed added', `${bedNumber.trim()} added to ${detailWard.name}.`)
      setQuickBedOpen(false)
      setBedNumber('')
      reload()
    } catch (err) {
      setBedError(getErrorMessage(err))
    } finally {
      setSavingBed(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await wardsApi.remove(deleting.id)
      toast.success('Ward deleted', `"${deleting.name}" removed.`)
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error('Cannot delete ward', getErrorMessage(err))
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const columns: ColumnDef<Ward>[] = [
    {
      key: 'name',
      header: 'Ward Name',
      sortable: true,
      sortValue: (w) => w.name,
      render: (w) => <span className="font-semibold text-deep-navy">{w.name}</span>,
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      sortValue: (w) => deptMap.get(w.departmentId) ?? '',
      render: (w) => <Badge tone="neutral">{deptMap.get(w.departmentId) ?? '—'}</Badge>,
    },
    {
      key: 'beds',
      header: 'Bed Breakdown',
      sortable: true,
      sortValue: (w) => occMap.get(w.id)?.totalBeds ?? 0,
      render: (w) => {
        const occ = occMap.get(w.id)
        if (!occ || occ.totalBeds === 0) {
          return <span className="text-xs text-light-on-surface-variant">0 beds</span>
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
            <Badge tone="success">{occ.availableBeds} Free</Badge>
            <Badge tone="navy">{occ.occupiedBeds} Occ</Badge>
            {occ.cleaningBeds > 0 && <Badge tone="warning">{occ.cleaningBeds} Clean</Badge>}
          </div>
        )
      },
    },
    {
      key: 'occupancy',
      header: 'Occupancy',
      sortable: true,
      sortValue: (w) => occMap.get(w.id)?.occupancyPercentage ?? 0,
      render: (w) => {
        const occ = occMap.get(w.id)
        if (!occ || occ.totalBeds === 0) return <span className="text-xs text-light-on-surface-variant">—</span>
        return (
          <div className="w-36 flex flex-col gap-1">
            <span className="text-xs font-mono tabular-nums text-deep-navy">{occ.occupancyPercentage}%</span>
            <ProgressBar value={occ.occupancyPercentage} />
          </div>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (w) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => setDetailWard(w)} leftIcon={<Eye className="w-3.5 h-3.5" />}>
            Beds
          </Button>
          <Button variant="outline" size="sm" onClick={() => openEdit(w)} leftIcon={<Pencil className="w-3.5 h-3.5" />}>
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleting(w)} aria-label={`Delete ${w.name}`}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  const detailBeds = useMemo(() => {
    if (!detailWard) return []
    return (data?.beds ?? []).filter((b) => b.wardId === detailWard.id)
  }, [detailWard, data?.beds])

  return (
    <>
      <PageHeader
        title="Wards & Beds Management"
        subtitle="Organize hospital wards by department and inspect ward-level bed readiness."
        badges={data ? <Badge tone="info">{data.wards.length} Wards</Badge> : undefined}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
              New Ward
            </Button>
          </>
        }
      />

      <FilterPanel
        hasActiveFilters={search !== '' || deptFilter !== 'ALL'}
        onReset={() => {
          setSearch('')
          setDeptFilter('ALL')
        }}
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search ward or department…" className="w-full sm:w-72" />
        <div className="w-full sm:w-52">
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
        getRowKey={(w) => w.id}
        loading={loading}
        error={error}
        onRetry={reload}
        onRowClick={setDetailWard}
        emptyTitle="No wards found"
        emptyDescription="Create a ward inside a department to start adding beds."
      />

      {/* Ward Create/Edit */}
      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? 'Edit Ward' : 'Create Ward'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="ward-form" variant="primary" loading={saving}>
              {editing ? 'Save Changes' : 'Create Ward'}
            </Button>
          </>
        }
      >
        <form id="ward-form" onSubmit={handleSave} className="flex flex-col gap-4">
          {formError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {formError}
            </div>
          )}
          <FormField label="Ward Name" htmlFor="ward-name" required hint="Unique within the department (2–100 chars)">
            <TextInput id="ward-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ICU-A" maxLength={100} />
          </FormField>
          <FormField label="Department" htmlFor="ward-dept" required>
            <SelectInput id="ward-dept" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">Select department…</option>
              {(data?.departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectInput>
          </FormField>
        </form>
      </Modal>

      {/* Ward Beds Drawer */}
      <Modal
        open={!!detailWard}
        onClose={() => {
          setDetailWard(null)
          setQuickBedOpen(false)
        }}
        variant="drawer"
        size="lg"
        title={detailWard ? `${detailWard.name} — Beds` : 'Ward Beds'}
        subtitle={detailWard ? deptMap.get(detailWard.departmentId) : undefined}
        footer={
          detailWard && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<BedDouble className="w-4 h-4" />}
              onClick={() => {
                setBedError(null)
                setQuickBedOpen(true)
              }}
            >
              Add Bed to Ward
            </Button>
          )
        }
      >
        {detailWard && (
          <div className="flex flex-col gap-4">
            {quickBedOpen && (
              <form onSubmit={handleQuickAddBed} className="rounded-md bg-soft-blue border border-light-outline-variant p-4 flex flex-col gap-3">
                <p className="text-xs font-semibold text-deep-navy">Quick Add Bed</p>
                {bedError && (
                  <p role="alert" className="text-xs text-light-error">{bedError}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormField label="Bed Number" required>
                    <TextInput value={bedNumber} onChange={(e) => setBedNumber(e.target.value)} placeholder="ICU-101" maxLength={50} />
                  </FormField>
                  <FormField label="Bed Type" required>
                    <TextInput value={bedType} onChange={(e) => setBedType(e.target.value)} placeholder="ICU" maxLength={50} />
                  </FormField>
                  <FormField label="Status">
                    <SelectInput value={bedStatus} onChange={(e) => setBedStatus(e.target.value as BedStatus)}>
                      {Object.values(BedStatus).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </SelectInput>
                  </FormField>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setQuickBedOpen(false)}>Cancel</Button>
                  <Button type="submit" variant="primary" size="sm" loading={savingBed}>Save Bed</Button>
                </div>
              </form>
            )}

            {detailBeds.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant py-6 text-center">No beds configured in this ward yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {detailBeds.map((bed) => (
                  <div key={bed.id} className="rounded-lg border border-light-outline-variant p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-semibold text-deep-navy">{bed.bedNumber}</p>
                      <p className="text-xs text-light-on-surface-variant">{bed.bedType}</p>
                    </div>
                    <StatusBadge status={bed.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title={`Delete ward "${deleting?.name ?? ''}"?`}
        description="Wards with dependent beds cannot be deleted. This action cannot be undone."
        confirmLabel="Delete Ward"
        destructive
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { bedsApi, departmentsApi, wardsApi } from '../../api/endpoints'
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
import { BedStatus, type Bed } from '../../types/api'
import { formatDateTime, formatEnumLabel } from '../../utils/format'

export function BedsPage() {
  const { timeZone } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [beds, wards, departments] = await Promise.all([
      bedsApi.list(signal),
      wardsApi.list(signal),
      departmentsApi.list(signal),
    ])
    return { beds, wards, departments }
  }, [])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [wardFilter, setWardFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Bed | null>(null)
  const [bedNumber, setBedNumber] = useState('')
  const [bedType, setBedType] = useState('GENERAL')
  const [wardId, setWardId] = useState('')
  const [status, setStatus] = useState<BedStatus>(BedStatus.AVAILABLE)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState<Bed | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const deptMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of data?.departments ?? []) map.set(d.id, d.name)
    return map
  }, [data?.departments])

  const wardMap = useMemo(() => {
    const map = new Map<string, { name: string; departmentId: string; departmentName: string }>()
    for (const w of data?.wards ?? []) {
      map.set(w.id, {
        name: w.name,
        departmentId: w.departmentId,
        departmentName: deptMap.get(w.departmentId) ?? '—',
      })
    }
    return map
  }, [data?.wards, deptMap])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.beds ?? []).filter((b) => {
      const ward = wardMap.get(b.wardId)
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      if (wardFilter !== 'ALL' && b.wardId !== wardFilter) return false
      if (deptFilter !== 'ALL' && ward?.departmentId !== deptFilter) return false
      if (!q) return true
      return (
        b.bedNumber.toLowerCase().includes(q) ||
        b.bedType.toLowerCase().includes(q) ||
        (ward?.name.toLowerCase().includes(q) ?? false) ||
        (ward?.departmentName.toLowerCase().includes(q) ?? false)
      )
    })
  }, [data?.beds, search, statusFilter, wardFilter, deptFilter, wardMap])

  const openCreate = () => {
    setEditing(null)
    setBedNumber('')
    setBedType('GENERAL')
    setWardId(data?.wards[0]?.id ?? '')
    setStatus(BedStatus.AVAILABLE)
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (b: Bed) => {
    setEditing(b)
    setBedNumber(b.bedNumber)
    setBedType(b.bedType)
    setWardId(b.wardId)
    setStatus(b.status)
    setFormError(null)
    setFormOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (bedNumber.trim().length < 1 || bedNumber.trim().length > 50) {
      setFormError('Bed number must be 1–50 characters.')
      return
    }
    if (bedType.trim().length < 2 || bedType.trim().length > 50) {
      setFormError('Bed type must be 2–50 characters.')
      return
    }
    if (!wardId) {
      setFormError('Please select a ward.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        await bedsApi.update(editing.id, {
          bedNumber: bedNumber.trim(),
          bedType: bedType.trim(),
          wardId,
          status,
        })
        toast.success('Bed updated', `${bedNumber.trim()} saved.`)
      } else {
        await bedsApi.create({
          bedNumber: bedNumber.trim(),
          bedType: bedType.trim(),
          wardId,
          status,
        })
        toast.success('Bed created', `${bedNumber.trim()} added.`)
      }
      setFormOpen(false)
      reload()
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleQuickStatus = async (bed: Bed, nextStatus: BedStatus) => {
    try {
      await bedsApi.update(bed.id, { status: nextStatus })
      toast.success('Bed status updated', `${bed.bedNumber} is now ${nextStatus}.`)
      reload()
    } catch (err) {
      toast.error('Status update failed', getErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await bedsApi.remove(deleting.id)
      toast.success('Bed deleted', `${deleting.bedNumber} removed.`)
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error('Cannot delete bed', getErrorMessage(err))
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const columns: ColumnDef<Bed>[] = [
    {
      key: 'bedNumber',
      header: 'Bed Number',
      sortable: true,
      sortValue: (b) => b.bedNumber,
      render: (b) => <span className="font-mono text-sm font-semibold text-deep-navy">{b.bedNumber}</span>,
    },
    {
      key: 'bedType',
      header: 'Type',
      sortable: true,
      sortValue: (b) => b.bedType,
      render: (b) => <Badge tone="neutral">{b.bedType}</Badge>,
    },
    {
      key: 'ward',
      header: 'Ward / Department',
      sortable: true,
      sortValue: (b) => wardMap.get(b.wardId)?.name ?? '',
      render: (b) => {
        const w = wardMap.get(b.wardId)
        return (
          <div>
            <p className="text-sm font-medium text-deep-navy">{w?.name ?? '—'}</p>
            <p className="text-xs text-light-on-surface-variant">{w?.departmentName ?? '—'}</p>
          </div>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (b) => b.status,
      render: (b) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={b.status} />
          <select
            aria-label={`Change status for ${b.bedNumber}`}
            value={b.status}
            onChange={(e) => void handleQuickStatus(b, e.target.value as BedStatus)}
            className="text-xs rounded border border-light-outline-variant bg-light-surface px-1.5 py-1 text-deep-navy focus:border-teal focus:outline-none"
          >
            {Object.values(BedStatus).map((st) => (
              <option key={st} value={st}>
                {formatEnumLabel(st)}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      sortable: true,
      sortValue: (b) => b.updatedAt,
      render: (b) => <span className="text-xs text-light-on-surface-variant tabular-nums">{formatDateTime(b.updatedAt, timeZone)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (b) => (
        <div className="inline-flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => openEdit(b)} leftIcon={<Pencil className="w-3.5 h-3.5" />}>
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleting(b)} aria-label={`Delete ${b.bedNumber}`}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Bed Directory"
        subtitle="Create, edit, filter, and manage operational status for individual hospital beds."
        badges={data ? <Badge tone="info">{data.beds.length} Beds</Badge> : undefined}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
              New Bed
            </Button>
          </>
        }
      />

      <FilterPanel
        hasActiveFilters={
          search !== '' || statusFilter !== 'ALL' || wardFilter !== 'ALL' || deptFilter !== 'ALL'
        }
        onReset={() => {
          setSearch('')
          setStatusFilter('ALL')
          setWardFilter('ALL')
          setDeptFilter('ALL')
        }}
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search bed number, type, ward…" className="w-full sm:w-64" />
        <div className="w-full sm:w-40">
          <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
            <option value="ALL">All Statuses</option>
            {Object.values(BedStatus).map((s) => (
              <option key={s} value={s}>{formatEnumLabel(s)}</option>
            ))}
          </SelectInput>
        </div>
        <div className="w-full sm:w-44">
          <SelectInput value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter department">
            <option value="ALL">All Departments</option>
            {(data?.departments ?? []).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </SelectInput>
        </div>
        <div className="w-full sm:w-44">
          <SelectInput value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} aria-label="Filter ward">
            <option value="ALL">All Wards</option>
            {(data?.wards ?? []).map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </SelectInput>
        </div>
      </FilterPanel>

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(b) => b.id}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No beds found"
        emptyDescription="Add beds to a ward or adjust your filters."
      />

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? 'Edit Bed' : 'Create Bed'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="bed-form" variant="primary" loading={saving}>
              {editing ? 'Save Changes' : 'Create Bed'}
            </Button>
          </>
        }
      >
        <form id="bed-form" onSubmit={handleSave} className="flex flex-col gap-4">
          {formError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Bed Number" htmlFor="bed-number" required hint="Unique across hospital">
              <TextInput id="bed-number" value={bedNumber} onChange={(e) => setBedNumber(e.target.value)} placeholder="ICU-101" maxLength={50} />
            </FormField>
            <FormField label="Bed Type" htmlFor="bed-type" required hint="e.g. ICU, GENERAL, STEP_DOWN">
              <TextInput id="bed-type" value={bedType} onChange={(e) => setBedType(e.target.value)} placeholder="ICU" maxLength={50} />
            </FormField>
          </div>
          <FormField label="Ward" htmlFor="bed-ward" required>
            <SelectInput id="bed-ward" value={wardId} onChange={(e) => setWardId(e.target.value)}>
              <option value="">Select ward…</option>
              {(data?.wards ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {deptMap.get(w.departmentId) ?? ''}
                </option>
              ))}
            </SelectInput>
          </FormField>
          <FormField label="Status" htmlFor="bed-status">
            <SelectInput id="bed-status" value={status} onChange={(e) => setStatus(e.target.value as BedStatus)}>
              {Object.values(BedStatus).map((s) => (
                <option key={s} value={s}>{formatEnumLabel(s)}</option>
              ))}
            </SelectInput>
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title={`Delete bed "${deleting?.bedNumber ?? ''}"?`}
        description="Occupied beds or beds with allocation history cannot be deleted. This action cannot be undone."
        confirmLabel="Delete Bed"
        destructive
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

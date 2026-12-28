import { Eye, Pencil, Plus, RefreshCw, UserPlus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { admissionsApi, departmentsApi, patientsApi } from '../../api/endpoints'
import { FormField, SelectInput, TextInput } from '../../components/forms/FormField'
import { DataTable, type ColumnDef } from '../../components/tables/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { FilterPanel } from '../../components/ui/FilterPanel'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { SearchInput } from '../../components/ui/SearchInput'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { Gender, type Patient } from '../../types/api'
import { formatDate, formatDateTime, formatEnumLabel, getPatientFullName, toDateInputValue } from '../../utils/format'

interface PatientFormState {
  patientNumber: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: Gender
  phone: string
}

const EMPTY_FORM: PatientFormState = {
  patientNumber: '',
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: Gender.NOT_SPECIFIED,
  phone: '',
}

export function PatientsPage() {
  const { timeZone } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [patients, admissions, departments] = await Promise.all([
      patientsApi.list(signal),
      admissionsApi.list(signal),
      departmentsApi.list(signal),
    ])
    return { patients, admissions, departments }
  }, [])

  const [search, setSearch] = useState('')
  const [genderFilter, setGenderFilter] = useState<string>('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Patient | null>(null)
  const [form, setForm] = useState<PatientFormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof PatientFormState, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [apiFormError, setApiFormError] = useState<string | null>(null)

  const [detailPatient, setDetailPatient] = useState<Patient | null>(null)

  const deptMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of data?.departments ?? []) map.set(d.id, d.name)
    return map
  }, [data?.departments])

  const filtered = useMemo(() => {
    const list = data?.patients ?? []
    const q = search.trim().toLowerCase()
    return list.filter((p) => {
      if (genderFilter !== 'ALL' && p.gender !== genderFilter) return false
      if (!q) return true
      return (
        p.patientNumber.toLowerCase().includes(q) ||
        getPatientFullName(p).toLowerCase().includes(q) ||
        (p.phone ?? '').includes(q)
      )
    })
  }, [data?.patients, search, genderFilter])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setApiFormError(null)
    setFormOpen(true)
  }

  const openEdit = (patient: Patient) => {
    setEditing(patient)
    setForm({
      patientNumber: patient.patientNumber,
      firstName: patient.firstName,
      lastName: patient.lastName ?? '',
      dateOfBirth: toDateInputValue(patient.dateOfBirth),
      gender: patient.gender,
      phone: patient.phone ?? '',
    })
    setFieldErrors({})
    setApiFormError(null)
    setFormOpen(true)
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof PatientFormState, string>> = {}
    const pn = form.patientNumber.trim()
    const fn = form.firstName.trim()
    const ln = form.lastName.trim()
    const ph = form.phone.trim()

    if (pn.length < 2 || pn.length > 50) {
      next.patientNumber = 'Patient number must be 2–50 characters.'
    }
    if (fn.length < 2 || fn.length > 100) {
      next.firstName = 'First name must be 2–100 characters.'
    }
    if (ln.length > 100) {
      next.lastName = 'Last name must be at most 100 characters.'
    }
    if (ph && !/^[0-9]{10}$/.test(ph)) {
      next.phone = 'Phone must be exactly 10 digits.'
    }
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setApiFormError(null)
    try {
      const dobIso = form.dateOfBirth ? new Date(`${form.dateOfBirth}T00:00:00.000Z`).toISOString() : undefined
      if (editing) {
        await patientsApi.update(editing.id, {
          patientNumber: form.patientNumber.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim() ? form.lastName.trim() : null,
          dateOfBirth: dobIso ?? null,
          gender: form.gender,
          phone: form.phone.trim() ? form.phone.trim() : null,
        })
        toast.success('Patient updated', `${form.firstName.trim()} (${form.patientNumber.trim()}) saved.`)
      } else {
        await patientsApi.create({
          patientNumber: form.patientNumber.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim() || undefined,
          dateOfBirth: dobIso,
          gender: form.gender,
          phone: form.phone.trim() || undefined,
        })
        toast.success('Patient registered', `${form.firstName.trim()} (${form.patientNumber.trim()}) created.`)
      }
      setFormOpen(false)
      reload()
    } catch (err) {
      setApiFormError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const columns: ColumnDef<Patient>[] = [
    {
      key: 'patientNumber',
      header: 'Patient ID',
      sortable: true,
      sortValue: (p) => p.patientNumber,
      render: (p) => <span className="font-mono text-xs font-semibold text-deep-navy">{p.patientNumber}</span>,
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      sortValue: (p) => getPatientFullName(p),
      render: (p) => <span className="font-medium text-deep-navy">{getPatientFullName(p)}</span>,
    },
    {
      key: 'gender',
      header: 'Gender',
      sortable: true,
      sortValue: (p) => p.gender,
      render: (p) => <Badge tone="neutral">{formatEnumLabel(p.gender)}</Badge>,
    },
    {
      key: 'dob',
      header: 'Date of Birth',
      sortable: true,
      sortValue: (p) => p.dateOfBirth ?? '',
      render: (p) => <span className="text-xs text-light-on-surface-variant tabular-nums">{formatDate(p.dateOfBirth, timeZone)}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (p) => <span className="font-mono text-xs text-light-on-surface-variant">{p.phone ?? '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Registered',
      sortable: true,
      sortValue: (p) => p.createdAt,
      render: (p) => <span className="text-xs text-light-on-surface-variant tabular-nums">{formatDate(p.createdAt, timeZone)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => setDetailPatient(p)} leftIcon={<Eye className="w-3.5 h-3.5" />}>
            View
          </Button>
          <Button variant="outline" size="sm" onClick={() => openEdit(p)} leftIcon={<Pencil className="w-3.5 h-3.5" />}>
            Edit
          </Button>
        </div>
      ),
    },
  ]

  const detailAdmissions = useMemo(() => {
    if (!detailPatient) return []
    return (data?.admissions ?? []).filter((a) => a.patientId === detailPatient.id)
  }, [detailPatient, data?.admissions])

  return (
    <>
      <PageHeader
        title="Patient Management"
        subtitle="Register, search, inspect, and update hospital patient records."
        badges={data ? <Badge tone="info">{data.patients.length} Total</Badge> : undefined}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<UserPlus className="w-4 h-4" />}>
              Register Patient
            </Button>
          </>
        }
      />

      <FilterPanel
        hasActiveFilters={search !== '' || genderFilter !== 'ALL'}
        onReset={() => {
          setSearch('')
          setGenderFilter('ALL')
        }}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search patient ID, name, or phone…"
          className="w-full sm:w-72"
        />
        <div className="w-full sm:w-44">
          <SelectInput
            aria-label="Filter by gender"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
          >
            <option value="ALL">All Genders</option>
            {Object.values(Gender).map((g) => (
              <option key={g} value={g}>
                {formatEnumLabel(g)}
              </option>
            ))}
          </SelectInput>
        </div>
      </FilterPanel>

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(p) => p.id}
        loading={loading}
        error={error}
        onRetry={reload}
        onRowClick={(p) => setDetailPatient(p)}
        emptyTitle="No patients found"
        emptyDescription="Register your first patient or adjust the current filters."
        emptyAction={
          <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
            Register Patient
          </Button>
        }
        caption="Registered hospital patients"
      />

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editing ? 'Edit Patient' : 'Register New Patient'}
        subtitle="Constraints match backend DTO validation rules."
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="patient-form" variant="primary" loading={submitting}>
              {editing ? 'Save Changes' : 'Register Patient'}
            </Button>
          </>
        }
      >
        <form id="patient-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {apiFormError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {apiFormError}
            </div>
          )}

          <FormField label="Patient Number" htmlFor="patientNumber" required error={fieldErrors.patientNumber} hint="Unique identifier, e.g. PAT-1001">
            <TextInput
              id="patientNumber"
              value={form.patientNumber}
              onChange={(e) => setForm((f) => ({ ...f, patientNumber: e.target.value }))}
              placeholder="PAT-1001"
              maxLength={50}
              invalid={!!fieldErrors.patientNumber}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="First Name" htmlFor="firstName" required error={fieldErrors.firstName}>
              <TextInput
                id="firstName"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                placeholder="Aarav"
                maxLength={100}
                invalid={!!fieldErrors.firstName}
              />
            </FormField>
            <FormField label="Last Name" htmlFor="lastName" error={fieldErrors.lastName}>
              <TextInput
                id="lastName"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                placeholder="Sharma"
                maxLength={100}
                invalid={!!fieldErrors.lastName}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Gender" htmlFor="gender">
              <SelectInput
                id="gender"
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as Gender }))}
              >
                {Object.values(Gender).map((g) => (
                  <option key={g} value={g}>
                    {formatEnumLabel(g)}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Date of Birth" htmlFor="dateOfBirth">
              <TextInput
                id="dateOfBirth"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField label="Phone Number" htmlFor="phone" error={fieldErrors.phone} hint="Optional 10-digit number (digits only)">
            <TextInput
              id="phone"
              type="tel"
              inputMode="numeric"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="9876543210"
              maxLength={10}
              invalid={!!fieldErrors.phone}
            />
          </FormField>
        </form>
      </Modal>

      {/* Details Drawer */}
      <Modal
        open={!!detailPatient}
        onClose={() => setDetailPatient(null)}
        variant="drawer"
        title={detailPatient ? getPatientFullName(detailPatient) : 'Patient Details'}
        subtitle={detailPatient ? `Patient ID: ${detailPatient.patientNumber}` : undefined}
        footer={
          detailPatient ? (
            <>
              <Button variant="outline" onClick={() => setDetailPatient(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                leftIcon={<Pencil className="w-4 h-4" />}
                onClick={() => {
                  const target = detailPatient
                  setDetailPatient(null)
                  openEdit(target)
                }}
              >
                Edit Patient
              </Button>
            </>
          ) : undefined
        }
      >
        {detailPatient && (
          <div className="flex flex-col gap-6">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-light-on-surface-variant">Patient Number</dt>
                <dd className="font-mono font-semibold text-deep-navy mt-0.5">{detailPatient.patientNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Gender</dt>
                <dd className="mt-0.5"><Badge tone="neutral">{formatEnumLabel(detailPatient.gender)}</Badge></dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Date of Birth</dt>
                <dd className="text-deep-navy mt-0.5">{formatDate(detailPatient.dateOfBirth, timeZone)}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Phone</dt>
                <dd className="font-mono text-deep-navy mt-0.5">{detailPatient.phone ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Registered</dt>
                <dd className="text-deep-navy mt-0.5">{formatDateTime(detailPatient.createdAt, timeZone)}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-on-surface-variant">Last Updated</dt>
                <dd className="text-deep-navy mt-0.5">{formatDateTime(detailPatient.updatedAt, timeZone)}</dd>
              </div>
            </dl>

            <div className="border-t border-light-outline-variant pt-4">
              <h3 className="text-sm font-semibold text-deep-navy mb-3">
                Admission History ({detailAdmissions.length})
              </h3>
              {detailAdmissions.length === 0 ? (
                <p className="text-xs text-light-on-surface-variant">No admissions recorded for this patient.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {detailAdmissions.map((adm) => (
                    <div key={adm.id} className="rounded-lg border border-light-outline-variant p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-deep-navy truncate">
                          {deptMap.get(adm.departmentId) ?? 'Department'}
                        </p>
                        <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                          {formatDateTime(adm.admissionDate, timeZone)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <StatusBadge status={adm.admissionType} dot={false} />
                        <StatusBadge status={adm.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

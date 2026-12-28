import { Building2, RefreshCw, Save } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { hospitalSettingsApi } from '../../api/endpoints'
import { FormField, TextAreaInput, TextInput } from '../../components/forms/FormField'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, LoadingState } from '../../components/ui/States'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime } from '../../utils/format'

const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
]

interface SettingsFormState {
  hospitalName: string
  address: string
  contactNumber: string
  email: string
  timeZone: string
}

export function SettingsPage() {
  const { setSettings } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload, setData } = useAsync(
    (signal) => hospitalSettingsApi.get(signal),
    [],
  )

  const [draft, setDraft] = useState<SettingsFormState | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof SettingsFormState, string>>>({})
  const [apiError, setApiError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const baseForm = useMemo<SettingsFormState>(
    () => ({
      hospitalName: data?.hospitalName ?? '',
      address: data?.address ?? '',
      contactNumber: data?.contactNumber ?? '',
      email: data?.email ?? '',
      timeZone: data?.timeZone ?? 'UTC',
    }),
    [data],
  )

  const form = draft ?? baseForm

  const updateField = <K extends keyof SettingsFormState>(key: K, value: SettingsFormState[K]) => {
    setDraft((prev) => ({ ...(prev ?? baseForm), [key]: value }))
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof SettingsFormState, string>> = {}
    const name = form.hospitalName.trim()
    const addr = form.address.trim()
    const phone = form.contactNumber.trim()
    const email = form.email.trim()
    const tz = form.timeZone.trim()

    if (name.length < 2 || name.length > 150) {
      next.hospitalName = 'Hospital name must be 2–150 characters.'
    }
    if (addr.length > 300) {
      next.address = 'Address must be at most 300 characters.'
    }
    if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) {
      next.contactNumber = 'Must be 7–20 chars containing only digits, spaces, +, -, or parentheses.'
    }
    if (email && (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      next.email = 'Enter a valid email address (max 150 characters).'
    }
    if (!tz) {
      next.timeZone = 'IANA timezone is required.'
    } else {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tz })
      } catch {
        next.timeZone = 'Enter a valid IANA time zone (e.g., "UTC", "Asia/Kolkata").'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    setApiError(null)
    try {
      const updated = await hospitalSettingsApi.update({
        hospitalName: form.hospitalName.trim(),
        address: form.address.trim() ? form.address.trim() : null,
        contactNumber: form.contactNumber.trim() ? form.contactNumber.trim() : null,
        email: form.email.trim() ? form.email.trim() : null,
        timeZone: form.timeZone.trim(),
      })
      setData(updated)
      setSettings(updated)
      setDraft(null)
      toast.success('Settings saved', 'Hospital configuration updated.')
    } catch (err) {
      setApiError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Hospital Settings"
        subtitle="Singleton hospital configuration stored in PostgreSQL via GET / PATCH /hospital-settings."
        actions={
          <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Reload
          </Button>
        }
      />

      {loading && <LoadingState label="Loading hospital settings…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card padding="lg" className="lg:col-span-8">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
              {apiError && (
                <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
                  {apiError}
                </div>
              )}

              <FormField label="Hospital Name" htmlFor="hs-name" required error={errors.hospitalName} hint="2–150 characters">
                <TextInput
                  id="hs-name"
                  value={form.hospitalName}
                  onChange={(e) => updateField('hospitalName', e.target.value)}
                  maxLength={150}
                  invalid={!!errors.hospitalName}
                />
              </FormField>

              <FormField label="Street Address" htmlFor="hs-address" error={errors.address} hint="Optional (max 300 characters)">
                <TextAreaInput
                  id="hs-address"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  maxLength={300}
                  invalid={!!errors.address}
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Contact Number" htmlFor="hs-phone" error={errors.contactNumber} hint="e.g. +91-80-26543210">
                  <TextInput
                    id="hs-phone"
                    value={form.contactNumber}
                    onChange={(e) => updateField('contactNumber', e.target.value)}
                    placeholder="+91-80-26543210"
                    maxLength={20}
                    invalid={!!errors.contactNumber}
                  />
                </FormField>
                <FormField label="Administrative Email" htmlFor="hs-email" error={errors.email} hint="e.g. admin@hospital-ai.org">
                  <TextInput
                    id="hs-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="admin@hospital-ai.org"
                    maxLength={150}
                    invalid={!!errors.email}
                  />
                </FormField>
              </div>

              <FormField label="Time Zone (IANA)" htmlFor="hs-tz" required error={errors.timeZone} hint="Used for displaying admission & allocation timestamps">
                <input
                  id="hs-tz"
                  list="iana-tz-list"
                  value={form.timeZone}
                  onChange={(e) => updateField('timeZone', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-sm text-light-on-surface focus:outline-none focus:ring-1 focus:ring-teal focus:border-teal"
                />
                <datalist id="iana-tz-list">
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz} />
                  ))}
                </datalist>
              </FormField>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-light-outline-variant">
                <Button variant="outline" onClick={() => setDraft(null)}>
                  Revert Changes
                </Button>
                <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="w-4 h-4" />}>
                  Save Settings
                </Button>
              </div>
            </form>
          </Card>

          <Card padding="lg" tone="soft" className="lg:col-span-4 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-deep-navy text-white flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-deep-navy">Record Metadata</h3>
                <p className="text-xs text-light-on-surface-variant">Single-hospital configuration</p>
              </div>
            </div>
            <dl className="flex flex-col gap-3 text-xs border-t border-light-outline-variant pt-3">
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Singleton Key</dt>
                <dd><Badge tone="neutral">{data.singletonKey}</Badge></dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Active Timezone</dt>
                <dd className="font-mono font-semibold text-deep-navy">{data.timeZone}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Last Updated</dt>
                <dd className="text-deep-navy tabular-nums">{formatDateTime(data.updatedAt, data.timeZone)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Created</dt>
                <dd className="text-deep-navy tabular-nums">{formatDateTime(data.createdAt, data.timeZone)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </>
  )
}

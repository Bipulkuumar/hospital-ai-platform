import { formatEnumLabel } from '../../utils/format'
import { Badge, type BadgeTone } from './Badge'

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  // Bed statuses
  AVAILABLE: 'success',
  OCCUPIED: 'navy',
  CLEANING: 'warning',
  MAINTENANCE: 'error',
  BLOCKED: 'error',

  // Admission statuses
  REQUESTED: 'warning',
  CONFIRMED: 'info',
  ADMITTED: 'teal',
  DISCHARGED: 'success',
  CANCELLED: 'neutral',

  // Admission types
  EMERGENCY: 'error',
  ELECTIVE: 'info',
  TRANSFER: 'warning',

  // Allocation statuses
  ACTIVE: 'teal',
  RELEASED: 'success',

  // Pending queue categories
  REQUESTED_AWAITING_CONFIRMATION: 'warning',
  CONFIRMED_AWAITING_BED: 'info',
  ADMITTED_AWAITING_BED: 'error',

  // General
  CONNECTED: 'success',
  NOT_CONNECTED: 'neutral',
  DEMO: 'warning',
}

const CUSTOM_LABELS: Record<string, string> = {
  REQUESTED_AWAITING_CONFIRMATION: 'Awaiting Confirmation',
  CONFIRMED_AWAITING_BED: 'Confirmed • No Bed',
  ADMITTED_AWAITING_BED: 'Admitted • No Bed',
  NOT_CONNECTED: 'Not Connected',
}

export interface StatusBadgeProps {
  status: string
  dot?: boolean
  pulse?: boolean
  label?: string
  className?: string
}

export function StatusBadge({ status, dot = true, pulse = false, label, className }: StatusBadgeProps) {
  const tone = STATUS_TONE_MAP[status] ?? 'neutral'
  const text = label ?? CUSTOM_LABELS[status] ?? formatEnumLabel(status)
  return (
    <Badge tone={tone} dot={dot} pulse={pulse} className={className}>
      {text}
    </Badge>
  )
}

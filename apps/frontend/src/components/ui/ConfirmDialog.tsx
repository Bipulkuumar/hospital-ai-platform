import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            className={
              destructive
                ? 'bg-light-error text-white border-light-error hover:bg-light-error/90'
                : undefined
            }
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={
            destructive
              ? 'w-10 h-10 rounded-full bg-light-error-container text-light-error flex items-center justify-center shrink-0'
              : 'w-10 h-10 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0'
          }
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-light-on-surface-variant leading-relaxed pt-1">{description}</p>
      </div>
    </Modal>
  )
}

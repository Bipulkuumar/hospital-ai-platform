import { ArrowRight, Gavel, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { PendingAdmissionItem } from '../../types/api'
import { formatDateTime, formatRelativeWait } from '../../utils/format'

export interface HumanApprovalWorkflowProps {
  pendingItems: PendingAdmissionItem[]
  timeZone?: string
}

export function HumanApprovalWorkflow({
  pendingItems,
  timeZone,
}: HumanApprovalWorkflowProps) {
  return (
    <section
      id="human-approval"
      aria-labelledby="approval-heading"
      className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm flex flex-col overflow-hidden"
    >
      <header className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
            <Gavel className="w-5 h-5" />
          </div>
          <div>
            <h3 id="approval-heading" className="text-[18px] font-semibold text-deep-navy">
              Human Approval Workflow
            </h3>
            <p className="text-xs text-light-on-surface-variant">
              Human-in-the-loop gate for future AI-proposed actions
            </p>
          </div>
        </div>
        <Badge tone="warning">AI Approvals Backend Not Implemented</Badge>
      </header>

      <div className="px-6 py-3 bg-soft-blue border-b border-light-outline-variant flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-deep-navy shrink-0 mt-0.5" />
        <p className="text-xs text-deep-navy leading-relaxed">
          <strong>Safety Policy:</strong> No AI approval or rejection API exists yet, so fake
          Approve/Reject controls are intentionally disabled here. Real admissions awaiting review
          or bed assignment from the NestJS backend are shown read-only below — use the real{' '}
          <Link to="/operations/allocations" className="font-semibold underline text-light-secondary">
            Bed Allocation Workspace
          </Link>{' '}
          or{' '}
          <Link to="/admin/admissions" className="font-semibold underline text-light-secondary">
            Admissions Management
          </Link>{' '}
          to perform actual persisted actions.
        </p>
      </div>

      {pendingItems.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-deep-navy">No pending admissions in queue</p>
          <p className="text-xs text-light-on-surface-variant mt-1">
            AI approval requests will appear here once an AI proposal &amp; audit backend is built.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-light-outline-variant">
          {pendingItems.slice(0, 5).map((item) => (
            <article
              key={item.admissionId}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={item.queueCategory} />
                  <StatusBadge status={item.admissionType} dot={false} />
                  <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                    {item.patientNumber} • Waiting {formatRelativeWait(item.admissionDate)}
                  </span>
                </div>
                <h4 className="text-[15px] font-semibold text-deep-navy truncate">
                  {item.patientName} — {item.departmentName}
                </h4>
                <p className="text-xs text-light-on-surface-variant">
                  Confirmed record from <span className="font-mono">GET /dashboard/pending-admissions</span> • Admitted {formatDateTime(item.admissionDate, timeZone)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <Link
                  to={
                    item.queueCategory === 'REQUESTED_AWAITING_CONFIRMATION'
                      ? '/admin/admissions'
                      : `/operations/allocations?admissionId=${encodeURIComponent(item.admissionId)}`
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface border border-light-outline-variant text-xs font-medium text-deep-navy hover:bg-soft-blue transition-colors"
                >
                  <span>
                    {item.queueCategory === 'REQUESTED_AWAITING_CONFIRMATION'
                      ? 'Open in Admissions'
                      : 'Allocate Real Bed'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

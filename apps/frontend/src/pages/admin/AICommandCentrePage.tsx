import { ClipboardCheck, RefreshCw, ShieldCheck } from 'lucide-react'
import { dashboardApi } from '../../api/endpoints'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, LoadingState } from '../../components/ui/States'
import { useHospital } from '../../context/HospitalContext'
import { AIRecommendations } from '../../features/ai-command-centre/AIRecommendations'
import { AIStatusPanel } from '../../features/ai-command-centre/AIStatusPanel'
import { AgentActivity } from '../../features/ai-command-centre/AgentActivity'
import { HumanApprovalWorkflow } from '../../features/ai-command-centre/HumanApprovalWorkflow'
import { OperationalIntelligence } from '../../features/ai-command-centre/OperationalIntelligence'
import { useAsync } from '../../hooks/useAsync'

export function AICommandCentrePage() {
  const { timeZone } = useHospital()
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [overview, bedOccupancy, pending] = await Promise.all([
      dashboardApi.getOverview(signal),
      dashboardApi.getBedOccupancy(signal),
      dashboardApi.getPendingAdmissions({ limit: 10, offset: 0 }, signal),
    ])
    return { overview, bedOccupancy, pending }
  }, [])

  return (
    <>
      <PageHeader
        title="AI Command Centre"
        subtitle="Visual reference layout rebuilt in React with live hospital records and transparent AI connection status."
        actions={
          <>
            <Badge tone="teal" className="px-3 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Human-in-the-loop Guardrails
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={reload}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh
            </Button>
            <a href="#human-approval">
              <Button variant="primary" size="sm" leftIcon={<ClipboardCheck className="w-4 h-4" />}>
                {data ? `${data.pending.total} Pending Queue Items` : 'Pending Queue'}
              </Button>
            </a>
          </>
        }
      />

      {/* 1. AI System Status (always renders accurately: AI Service Not Connected) */}
      <AIStatusPanel />

      {/* 2. Operational Intelligence (live backend occupancy + explicit forecast placeholder) */}
      {loading && <LoadingState label="Loading live hospital intelligence…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}
      {data && !loading && !error && (
        <OperationalIntelligence overview={data.overview} bedOccupancy={data.bedOccupancy} />
      )}

      {/* 3. Multi-Agent Activity */}
      <AgentActivity />

      {/* 4. AI Recommendations */}
      <AIRecommendations />

      {/* 5. Human Approval Workflow */}
      <HumanApprovalWorkflow pendingItems={data?.pending.items ?? []} timeZone={timeZone} />
    </>
  )
}

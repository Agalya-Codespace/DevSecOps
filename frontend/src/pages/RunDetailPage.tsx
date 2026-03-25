import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, ShieldAlert, Radar, Brain, BarChart2,
  Lock, Zap, Activity, Database, RefreshCcw
} from 'lucide-react'
import { pipelinesApi, PipelineRun } from '../services/api'
import RiskBadge from '../components/RiskBadge'
import StatusBadge from '../components/StatusBadge'

interface ModuleCardProps {
  number: number
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}

function ModuleCard({ number, title, icon, children }: ModuleCardProps) {
  return (
    <div className="card space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-md bg-brand-900/60 flex items-center justify-center text-brand-400 text-xs font-bold">
          {number}
        </div>
        <div className="flex items-center gap-2 text-gray-200 font-semibold text-sm">
          {icon} {title}
        </div>
      </div>
      {children}
    </div>
  )
}

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex justify-between items-start py-1.5 border-b border-gray-800/60 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-xs text-gray-200 text-right max-w-xs ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

export default function RunDetailPage() {
  const { runId } = useParams<{ runId: string }>()
  const [run, setRun] = useState<PipelineRun | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!runId) return
    pipelinesApi.getRun(runId).then((r) => { setRun(r.data); setLoading(false) })
  }, [runId])

  if (loading)
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    )
  if (!run) return <div className="p-6 text-gray-400">Run not found.</div>

  const responseDetails = run.response_details as { actions_taken?: string[]; rollback?: boolean; notify?: boolean } | null

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <Link to="/pipelines" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300 mb-3 transition-colors">
          <ArrowLeft size={15} /> Back to Pipelines
        </Link>
        <div className="flex items-center gap-4 flex-wrap">
          <h1 className="text-2xl font-bold text-white">Run Analysis Report</h1>
          <StatusBadge status={run.status} />
          <RiskBadge level={run.risk_level} />
        </div>
        <p className="text-xs text-gray-500 mt-1 font-mono">{run.id}</p>
      </div>

      {/* Summary banner */}
      <div className={`rounded-xl p-4 border flex items-center gap-4 ${
        run.risk_level === 'HIGH'
          ? 'bg-red-900/20 border-red-700/50'
          : run.risk_level === 'MEDIUM'
          ? 'bg-yellow-900/20 border-yellow-700/50'
          : 'bg-green-900/20 border-green-700/50'
      }`}>
        <div className="text-3xl">
          {run.risk_level === 'HIGH' ? '🚫' : run.risk_level === 'MEDIUM' ? '🔐' : '✅'}
        </div>
        <div>
          <p className="font-bold text-white">{run.zero_trust_decision}</p>
          <p className="text-sm text-gray-300">{run.response_action} — {run.triage_summary}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Module 1 */}
        <ModuleCard number={1} title="Artifact Collection" icon={<Database size={15} />}>
          <Row label="Lines of Code" value={run.lines_of_code.toLocaleString()} />
          <Row label="Dependencies" value={run.dependencies} />
          <Row label="Misconfigurations" value={run.misconfigurations} />
          <Row label="Known CVEs" value={run.known_vulnerabilities} />
          <Row label="Privilege Issues" value={run.privilege_issues} />
          <Row label="Runtime Anomaly" value={run.runtime_anomaly ? '⚠️ Yes' : '✅ No'} />
        </ModuleCard>

        {/* Module 2 */}
        <ModuleCard number={2} title="Security Scanning" icon={<Activity size={15} />}>
          <Row label="Scan Score (CVEs + Misconfigs)" value={<span className="font-bold text-lg text-white">{run.scan_score}</span>} />
          <Row label="Known Vulnerabilities" value={run.known_vulnerabilities} />
          <Row label="Misconfigurations" value={run.misconfigurations} />
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-400">
            Composite score used as primary signal by the Risk Scoring Engine (Module 6).
          </div>
        </ModuleCard>

        {/* Module 3 */}
        <ModuleCard number={3} title="Threat Detection (ML)" icon={<ShieldAlert size={15} />}>
          <Row label="Threat Probability" value={
            <span className={`font-bold text-lg ${run.threat_probability >= 0.5 ? 'text-red-400' : 'text-green-400'}`}>
              {(run.threat_probability * 100).toFixed(1)}%
            </span>
          } />
          <Row label="Threat Detected" value={run.threat_detected ? '⚠️ Yes' : '✅ No'} />
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-400">
            Random Forest Classifier (R²=0.938) trained on 7 pipeline artifact features.
          </div>
        </ModuleCard>

        {/* Module 4 */}
        <ModuleCard number={4} title="Anomaly Detection" icon={<Radar size={15} />}>
          <Row label="Status" value={
            <span className={run.anomaly_status === 'Anomaly Detected' ? 'text-yellow-400 font-semibold' : 'text-green-400'}>
              {run.anomaly_status}
            </span>
          } />
          <Row label="Runtime Anomaly Flag" value={run.runtime_anomaly ? '1 (flagged)' : '0 (normal)'} />
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-400">
            Baseline behavioral analysis. Production extends with Isolation Forest and LSTM models.
          </div>
        </ModuleCard>

        {/* Module 5 */}
        <ModuleCard number={5} title="LLM Vulnerability Triage" icon={<Brain size={15} />}>
          <Row label="Severity" value={
            <span className={`font-bold ${
              run.triage_severity === 'CRITICAL' ? 'text-red-400' :
              run.triage_severity === 'MODERATE' ? 'text-yellow-400' : 'text-green-400'
            }`}>{run.triage_severity}</span>
          } />
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-300 leading-relaxed">
            {run.triage_summary}
          </div>
        </ModuleCard>

        {/* Module 6 */}
        <ModuleCard number={6} title="Risk Scoring Engine" icon={<BarChart2 size={15} />}>
          <Row label="Risk Score" value={<span className="text-xl font-bold text-white">{run.risk_score_value}</span>} />
          <Row label="Risk Level" value={<RiskBadge level={run.risk_level} />} />
          <Row label="Threshold (HIGH)" value="> 20" />
          <Row label="Threshold (MEDIUM)" value="> 10" />
        </ModuleCard>

        {/* Module 7 */}
        <ModuleCard number={7} title="Zero Trust Enforcement" icon={<Lock size={15} />}>
          <div className={`rounded-lg p-4 text-center font-bold text-lg border ${
            run.zero_trust_decision === 'Access Denied'
              ? 'bg-red-900/30 text-red-400 border-red-700/50'
              : run.zero_trust_decision === 'Additional Authentication Required'
              ? 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50'
              : 'bg-green-900/30 text-green-400 border-green-700/50'
          }`}>
            {run.zero_trust_decision}
          </div>
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-400">
            "Never Trust, Always Verify" — every pipeline action re-evaluated per current risk.
          </div>
        </ModuleCard>

        {/* Module 8 */}
        <ModuleCard number={8} title="Automated Incident Response" icon={<Zap size={15} />}>
          <Row label="Action" value={<span className="font-semibold text-white">{run.response_action}</span>} />
          {responseDetails?.actions_taken && (
            <ul className="space-y-1 mt-1">
              {responseDetails.actions_taken.map((a: string, i: number) => (
                <li key={i} className="flex items-center gap-2 text-xs text-gray-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
                  {a}
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-3 mt-1 text-xs">
            <span className={`px-2 py-1 rounded ${responseDetails?.rollback ? 'bg-red-900/30 text-red-400' : 'bg-gray-800 text-gray-500'}`}>
              Rollback: {responseDetails?.rollback ? 'Yes' : 'No'}
            </span>
            <span className={`px-2 py-1 rounded ${responseDetails?.notify ? 'bg-yellow-900/30 text-yellow-400' : 'bg-gray-800 text-gray-500'}`}>
              Notify: {responseDetails?.notify ? 'Yes' : 'No'}
            </span>
          </div>
        </ModuleCard>

        {/* Module 9 */}
        <ModuleCard number={9} title="Monitoring & Feedback" icon={<RefreshCcw size={15} />}>
          <Row label="Started" value={new Date(run.started_at).toLocaleString()} />
          <Row label="Completed" value={run.completed_at ? new Date(run.completed_at).toLocaleString() : '—'} />
          <Row
            label="Duration"
            value={
              run.completed_at
                ? `${((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000).toFixed(2)}s`
                : '—'
            }
          />
          <div className="bg-gray-800/50 rounded-lg p-3 text-xs text-gray-400">
            Run data feeds back into model retraining. Incidents retrain anomaly & threat classifiers.
          </div>
        </ModuleCard>
      </div>

      <div className="text-center text-xs text-gray-600 pb-4">
        AI-Driven DevSecOps Platform · Run ID: {run.id}
      </div>
    </div>
  )
}

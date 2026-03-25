import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  ShieldAlert, ShieldCheck, Activity, AlertTriangle,
  Ban, Radar, TrendingUp
} from 'lucide-react'
import { pipelinesApi, DashboardStats, PipelineRun } from '../services/api'
import StatCard from '../components/StatCard'
import RiskBadge from '../components/RiskBadge'
import StatusBadge from '../components/StatusBadge'

const RISK_COLORS = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#34d399' }
const PIE_COLORS = ['#f87171', '#fbbf24', '#34d399']

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [runs, setRuns] = useState<PipelineRun[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([pipelinesApi.getDashboardStats(), pipelinesApi.listRuns()])
      .then(([s, r]) => {
        setStats(s.data)
        setRuns(r.data.slice(0, 10))
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading)
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    )

  const pieData = stats
    ? [
        { name: 'HIGH', value: stats.high_risk },
        { name: 'MEDIUM', value: stats.medium_risk },
        { name: 'LOW', value: stats.low_risk },
      ]
    : []

  const barData = runs.slice(0, 8).map((r, i) => ({
    name: `Run ${i + 1}`,
    score: r.risk_score_value,
    threat: Math.round(r.threat_probability * 100),
  }))

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
        <p className="text-gray-400 text-sm mt-0.5">Real-time AI pipeline security monitoring</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Runs" value={stats?.total_runs ?? 0} color="default" icon={<Activity size={22} />} />
        <StatCard label="Threats Detected" value={stats?.threats_detected ?? 0} color="red" icon={<ShieldAlert size={22} />} />
        <StatCard label="Pipelines Blocked" value={stats?.pipelines_blocked ?? 0} color="red" icon={<Ban size={22} />} />
        <StatCard label="Anomalies" value={stats?.anomalies_detected ?? 0} color="yellow" icon={<Radar size={22} />} />
        <StatCard label="High Risk" value={stats?.high_risk ?? 0} color="red" icon={<AlertTriangle size={22} />} />
        <StatCard label="Medium Risk" value={stats?.medium_risk ?? 0} color="yellow" />
        <StatCard label="Low Risk" value={stats?.low_risk ?? 0} color="green" icon={<ShieldCheck size={22} />} />
        <StatCard
          label="Avg Threat Prob"
          value={`${((stats?.avg_threat_probability ?? 0) * 100).toFixed(1)}%`}
          color="purple"
          icon={<TrendingUp size={22} />}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Risk Distribution</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Risk Score vs Threat % (Last 8 Runs)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData}>
              <XAxis dataKey="name" stroke="#4b5563" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis stroke="#4b5563" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="score" name="Risk Score" fill="#6366f1" radius={[3, 3, 0, 0]} />
              <Bar dataKey="threat" name="Threat %" fill="#f87171" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent runs */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-300">Recent Pipeline Runs</h2>
          <Link to="/pipelines" className="text-xs text-brand-400 hover:underline">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Risk</th>
                <th className="pb-3 pr-4">Threat %</th>
                <th className="pb-3 pr-4">Zero Trust</th>
                <th className="pb-3 pr-4">Action</th>
                <th className="pb-3">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-gray-800/40 transition-colors">
                  <td className="py-3 pr-4"><StatusBadge status={run.status} /></td>
                  <td className="py-3 pr-4"><RiskBadge level={run.risk_level} /></td>
                  <td className="py-3 pr-4 tabular-nums">
                    {(run.threat_probability * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 text-gray-300 text-xs">{run.zero_trust_decision}</td>
                  <td className="py-3 pr-4 text-gray-300 text-xs">{run.response_action}</td>
                  <td className="py-3 text-gray-500 text-xs">
                    {new Date(run.started_at).toLocaleString()}
                  </td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500 text-xs">
                    No pipeline runs yet. Trigger one from the Pipelines page.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

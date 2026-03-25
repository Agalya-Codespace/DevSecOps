import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GitBranch, Play, Plus, ChevronRight } from 'lucide-react'
import { pipelinesApi, projectsApi, Pipeline, Project, PipelineRun, ArtifactInput } from '../services/api'
import RiskBadge from '../components/RiskBadge'
import StatusBadge from '../components/StatusBadge'

const defaultArtifact: ArtifactInput = {
  lines_of_code: 1200,
  dependencies: 18,
  misconfigurations: 2,
  known_vulnerabilities: 4,
  privilege_issues: 1,
  runtime_anomaly: 0,
}

export default function PipelinesPage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [runs, setRuns] = useState<PipelineRun[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [showTrigger, setShowTrigger] = useState<string | null>(null)
  const [newPipeline, setNewPipeline] = useState({ name: '', project_id: '' })
  const [artifact, setArtifact] = useState<ArtifactInput>(defaultArtifact)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const navigate = useNavigate()

  const load = async () => {
    const [pl, pr, ru] = await Promise.all([
      pipelinesApi.list(),
      projectsApi.list(),
      pipelinesApi.listRuns(),
    ])
    setPipelines(pl.data)
    setProjects(pr.data)
    setRuns(ru.data)
    setFetching(false)
  }

  useEffect(() => { load() }, [])

  const handleCreatePipeline = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await pipelinesApi.create(newPipeline)
      setShowCreate(false)
      setNewPipeline({ name: '', project_id: '' })
      load()
    } finally { setLoading(false) }
  }

  const handleTrigger = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showTrigger) return
    setLoading(true)
    try {
      const res = await pipelinesApi.triggerRun({ pipeline_id: showTrigger, artifact })
      setShowTrigger(null)
      navigate(`/runs/${res.data.id}`)
    } finally { setLoading(false) }
  }

  const setArt = (k: keyof ArtifactInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setArtifact((a) => ({ ...a, [k]: Number(e.target.value) }))

  const pipelineRuns = (id: string) => runs.filter((r) => r.pipeline_id === id)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Pipelines</h1>
          <p className="text-gray-400 text-sm mt-0.5">Trigger AI security analysis on your CI/CD pipelines</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowCreate(!showCreate)}>
          <Plus size={16} /> New Pipeline
        </button>
      </div>

      {/* Create pipeline form */}
      {showCreate && (
        <form onSubmit={handleCreatePipeline} className="card border-brand-700/40 space-y-4">
          <h2 className="text-sm font-semibold text-gray-200">New Pipeline</h2>
          <div>
            <label className="label">Pipeline name *</label>
            <input className="input" value={newPipeline.name} onChange={(e) => setNewPipeline((p) => ({ ...p, name: e.target.value }))} required placeholder="Build & Deploy" />
          </div>
          <div>
            <label className="label">Project</label>
            <select
              className="input"
              value={newPipeline.project_id}
              onChange={(e) => setNewPipeline((p) => ({ ...p, project_id: e.target.value }))}
            >
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Creating…' : 'Create'}</button>
            <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Trigger run modal */}
      {showTrigger && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleTrigger} className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-lg space-y-4">
            <h2 className="text-lg font-bold text-white">Trigger Security Analysis</h2>
            <p className="text-xs text-gray-400">Enter your pipeline artifact metrics — the AI will run all 9 security modules.</p>

            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(defaultArtifact) as (keyof ArtifactInput)[]).map((k) => (
                <div key={k}>
                  <label className="label capitalize">{k.replace(/_/g, ' ')}</label>
                  <input
                    type="number"
                    min={0}
                    max={k === 'runtime_anomaly' ? 1 : undefined}
                    className="input"
                    value={artifact[k]}
                    onChange={setArt(k)}
                  />
                </div>
              ))}
            </div>

            <div className="bg-gray-800 rounded-lg p-3 text-xs text-gray-400">
              <strong className="text-gray-300">runtime_anomaly:</strong> 0 = normal, 1 = anomaly detected
            </div>

            <div className="flex gap-3">
              <button type="submit" className="btn-primary flex items-center gap-2" disabled={loading}>
                <Play size={15} />{loading ? 'Analysing…' : 'Run Analysis'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setShowTrigger(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {fetching ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-7 h-7 rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : pipelines.length === 0 ? (
        <div className="card text-center py-16">
          <GitBranch size={40} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400">No pipelines yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pipelines.map((pl) => {
            const plRuns = pipelineRuns(pl.id)
            const lastRun = plRuns[0]
            return (
              <div key={pl.id} className="card space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-brand-900/50 flex items-center justify-center">
                      <GitBranch size={17} className="text-brand-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-100">{pl.name}</h3>
                      <p className="text-xs text-gray-500">{plRuns.length} runs</p>
                    </div>
                  </div>
                  <button
                    className="btn-primary flex items-center gap-2 text-sm py-1.5"
                    onClick={() => { setArtifact(defaultArtifact); setShowTrigger(pl.id) }}
                  >
                    <Play size={14} /> Trigger Run
                  </button>
                </div>

                {plRuns.length > 0 && (
                  <div className="border-t border-gray-800 pt-3">
                    <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Recent runs</p>
                    <div className="space-y-2">
                      {plRuns.slice(0, 3).map((r) => (
                        <button
                          key={r.id}
                          onClick={() => navigate(`/runs/${r.id}`)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-gray-800/50 hover:bg-gray-800 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3">
                            <StatusBadge status={r.status} />
                            <RiskBadge level={r.risk_level} />
                            <span className="text-xs text-gray-400">{r.response_action}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            {new Date(r.started_at).toLocaleString()}
                            <ChevronRight size={14} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {lastRun && (
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                      <p className="text-lg font-bold text-white">{(lastRun.threat_probability * 100).toFixed(0)}%</p>
                      <p className="text-xs text-gray-500">Threat Prob</p>
                    </div>
                    <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                      <p className="text-lg font-bold text-white">{lastRun.scan_score}</p>
                      <p className="text-xs text-gray-500">Scan Score</p>
                    </div>
                    <div className="bg-gray-800/40 rounded-lg p-3 text-center">
                      <p className="text-lg font-bold text-white">{lastRun.anomaly_status === 'Anomaly Detected' ? '⚠️' : '✅'}</p>
                      <p className="text-xs text-gray-500">Anomaly</p>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

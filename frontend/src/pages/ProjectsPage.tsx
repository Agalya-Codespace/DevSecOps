import { useEffect, useState } from 'react'
import { FolderKanban, Plus, Trash2, ExternalLink } from 'lucide-react'
import { projectsApi, Project } from '../services/api'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', repo_url: '' })
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  const load = () =>
    projectsApi.list().then((r) => { setProjects(r.data); setFetching(false) })

  useEffect(() => { load() }, [])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await projectsApi.create(form)
      setForm({ name: '', description: '', repo_url: '' })
      setShowForm(false)
      load()
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this project?')) return
    await projectsApi.delete(id)
    setProjects((p) => p.filter((x) => x.id !== id))
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects</h1>
          <p className="text-gray-400 text-sm mt-0.5">Manage your DevSecOps projects</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="card space-y-4 border-brand-700/50">
          <h2 className="text-sm font-semibold text-gray-200">New Project</h2>
          <div>
            <label className="label">Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required placeholder="My Microservice" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input resize-none"
              rows={2}
              value={form.description}
              onChange={set('description') as React.ChangeEventHandler<HTMLTextAreaElement>}
              placeholder="What this project does…"
            />
          </div>
          <div>
            <label className="label">Repository URL</label>
            <input className="input" value={form.repo_url} onChange={set('repo_url')} placeholder="https://github.com/org/repo" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating…' : 'Create Project'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Projects grid */}
      {fetching ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-7 h-7 rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : projects.length === 0 ? (
        <div className="card text-center py-16">
          <FolderKanban size={40} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400">No projects yet. Create your first one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="card hover:border-gray-700 transition-colors group">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-900/50 flex items-center justify-center">
                    <FolderKanban size={16} className="text-brand-400" />
                  </div>
                  <h3 className="font-semibold text-gray-100">{p.name}</h3>
                </div>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-500 hover:text-red-400 transition-all"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              {p.description && (
                <p className="text-xs text-gray-400 mt-3 line-clamp-2">{p.description}</p>
              )}
              {p.repo_url && (
                <a
                  href={p.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-xs text-brand-400 mt-3 hover:underline"
                >
                  <ExternalLink size={11} /> {p.repo_url.replace('https://', '')}
                </a>
              )}
              <p className="text-xs text-gray-600 mt-3">
                Created {new Date(p.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; username: string; password: string; full_name?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post<{ access_token: string; refresh_token: string }>('/auth/login', data),
}

// ── Projects ──────────────────────────────────────────────────────────────────
export const projectsApi = {
  list: () => api.get<Project[]>('/projects/'),
  create: (data: { name: string; description?: string; repo_url?: string }) =>
    api.post<Project>('/projects/', data),
  delete: (id: string) => api.delete(`/projects/${id}`),
}

// ── Pipelines ─────────────────────────────────────────────────────────────────
export const pipelinesApi = {
  list: () => api.get<Pipeline[]>('/pipelines/'),
  create: (data: { name: string; project_id: string }) =>
    api.post<Pipeline>('/pipelines/', data),
  triggerRun: (data: TriggerRunPayload) =>
    api.post<PipelineRun>('/pipelines/runs', data),
  listRuns: () => api.get<PipelineRun[]>('/pipelines/runs'),
  getRun: (id: string) => api.get<PipelineRun>(`/pipelines/runs/${id}`),
  getDashboardStats: () => api.get<DashboardStats>('/pipelines/dashboard/stats'),
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface Project {
  id: string
  name: string
  description?: string
  repo_url?: string
  owner_id: string
  created_at: string
}

export interface Pipeline {
  id: string
  name: string
  project_id: string
  created_at: string
}

export interface ArtifactInput {
  lines_of_code: number
  dependencies: number
  misconfigurations: number
  known_vulnerabilities: number
  privilege_issues: number
  runtime_anomaly: number
}

export interface TriggerRunPayload {
  pipeline_id: string
  artifact: ArtifactInput
}

export interface PipelineRun {
  id: string
  pipeline_id: string
  status: 'PENDING' | 'RUNNING' | 'BLOCKED' | 'ALLOWED' | 'FAILED'
  started_at: string
  completed_at?: string
  lines_of_code: number
  dependencies: number
  misconfigurations: number
  known_vulnerabilities: number
  privilege_issues: number
  runtime_anomaly: number
  scan_score: number
  threat_probability: number
  threat_detected: boolean
  anomaly_status: string
  triage_summary?: string
  triage_severity?: string
  risk_score_value: number
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH'
  zero_trust_decision?: string
  response_action?: string
  response_details?: Record<string, unknown>
}

export interface DashboardStats {
  total_runs: number
  high_risk: number
  medium_risk: number
  low_risk: number
  threats_detected: number
  pipelines_blocked: number
  anomalies_detected: number
  avg_threat_probability: number
}

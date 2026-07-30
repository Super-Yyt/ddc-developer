import api from './client'

export interface AdminStats {
  users: number
  active_users: number
  staff_users: number
  softwares: number
  versions: number
  downloads: number
  store_apps: number
  store_pending: number
  games: number
  games_pending: number
  oauth_apps: number
  telemetry_events: number
  open_issues: number
  announcements: number
  beta_sessions: number
}

export interface AdminUser {
  id: number
  username: string
  email: string
  nickname: string
  avatar: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined: string
  last_login: string | null
  software_count: number
  store_app_count: number
  game_count: number
}

export interface AdminSoftware {
  id: string
  name: string
  slug: string
  owner: string
  owner_id: number
  platforms: string[]
  is_active: boolean
  created_at: string
  version_count: number
  download_count: number
  issue_count: number
}

export interface AdminContent {
  id: string
  type: 'store' | 'game'
  name: string
  slug: string
  owner: string
  status: string
  badges: string[]
  reason: string
  created_at: string
  downloads: number
  views: number
}

export const adminApi = {
  overview: () => api.get('/admin-panel/overview/'),
  users: (params?: { search?: string; state?: string }) => api.get<AdminUser[]>('/admin-panel/users/', { params }),
  updateUser: (id: number, data: { is_active?: boolean; is_staff?: boolean }) => api.patch<AdminUser>(`/admin-panel/users/${id}/`, data),
  softwares: (search = '') => api.get<AdminSoftware[]>('/admin-panel/softwares/', { params: { search } }),
  updateSoftware: (id: string, is_active: boolean) => api.patch(`/admin-panel/softwares/${id}/`, { is_active }),
  content: (params: { type: string; state: string; search?: string }) => api.get<AdminContent[]>('/admin-panel/content/', { params }),
  moderate: (type: string, id: string, data: { action: string; reason?: string; badges?: string[] }) => api.post(`/admin-panel/moderation/${type}/${id}/`, data),
  operations: () => api.get('/admin-panel/operations/'),
  resources: (resource: string, search = '') => api.get(`/admin-panel/resources/${resource}/`, { params: { search } }),
  createResource: (resource: string, data: Record<string, unknown>) => api.post(`/admin-panel/resources/${resource}/`, data),
  updateResource: (resource: string, id: string, data: Record<string, unknown>) => api.patch(`/admin-panel/resources/${resource}/${id}/`, data),
  deleteResource: (resource: string, id: string) => api.delete(`/admin-panel/resources/${resource}/${id}/`),
}

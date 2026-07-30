import api from './client'

export interface Announcement {
  id: string
  software: string
  software_name: string
  announcement_type: 'urgent' | 'update' | 'operation' | 'custom'
  title: string
  content: string
  filter_type: 'all' | 'version' | 'channel'
  filter_versions: string[]
  filter_channels: string[]
  status: 'draft' | 'published' | 'expired'
  published_at: string | null
  expires_at: string | null
  created_at: string
}

export const announcementApi = {
  list: (softwareId?: string) => api.get<Announcement[]>('/announcement/announcements/', { params: softwareId ? { software: softwareId } : {} }),
  get: (id: string) => api.get<Announcement>(`/announcement/announcements/${id}/`),
  create: (data: Partial<Announcement>) => api.post<Announcement>('/announcement/announcements/', data),
  update: (id: string, data: Partial<Announcement>) => api.put<Announcement>(`/announcement/announcements/${id}/`, data),
  delete: (id: string) => api.delete(`/announcement/announcements/${id}/`),
  publish: (id: string) => api.post<Announcement>(`/announcement/announcements/${id}/publish/`),
  markRead: (id: string) => api.post(`/announcement/announcements/${id}/mark_read/`),
  
  // 客户端 API（使用 token）
  clientList: (token: string) => api.get<Announcement[]>('/announcement/client/announcements/', { params: { token } }),
}

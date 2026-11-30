import api from './client'

export interface OSGamesCategory {
  id: string
  name: string
  slug: string
  icon: string
  description: string
  sort_order: number
  is_active: boolean
  game_count?: number
  created_at?: string
}

export interface OSGamesGame {
  id: string
  name: string
  slug: string
  subtitle: string
  short_description: string
  description: string
  category: string | null
  category_name: string
  tags: string[]
  developer: string
  developer_name: string
  icon_url: string
  cover_url: string
  platforms: string[]
  price_type: 'free' | 'paid' | 'donation'
  price: number
  donation_url: string
  gitea_repo: string
  gitea_url: string
  gitea_repo_full_name?: string
  gitea_repo_url?: string
  gitea_repo_id?: string
  github_repo?: string
  github_repo_full_name?: string
  github_repo_url?: string
  github_repo_id?: string
  distribute_software: string | null
  download_count: number
  view_count: number
  rating_average: number
  rating_count: number
  review_count: number
  status: string
  badges: string[]
  website_url: string
  source_url: string
  rejection_reason: string
  // 自定义链接
  custom_links: { label: string; url: string; action: 'open' | 'copy' }[]
  screenshots: { id: string; image_url: string; video_url: string; sort_order: number }[]
  versions: { id: string; version: string; platform: string; file_url: string; file_size: number; release_notes: string; is_latest: boolean }[]
  published_at: string
  created_at: string
}

export type OSGamesGamePayload = Partial<Omit<OSGamesGame, 'screenshots'>> & {
  screenshots?: Array<{ image_url: string; video_url?: string; sort_order?: number }>
}

// 游戏 Issue（反馈），对应后端 GameIssueSerializer
export interface GameIssue {
  id: number
  title: string
  content: string
  issue_type: string
  status: string
  username: string
  created_at: string
}

export const osgamesApi = {
  // 开发者 API
  list: () => api.get<OSGamesGame[]>('/osgames/games/'),
  get: (id: string) => api.get<OSGamesGame>(`/osgames/games/${encodeURIComponent(id)}/`),
  create: (data: OSGamesGamePayload) => api.post<OSGamesGame>('/osgames/games/', data),
  update: (id: string, data: OSGamesGamePayload) => api.put<OSGamesGame>(`/osgames/games/${encodeURIComponent(id)}/`, data),
  delete: (id: string) => api.delete(`/osgames/games/${encodeURIComponent(id)}/`),
  submit: (id: string) => api.post(`/osgames/games/${encodeURIComponent(id)}/submit/`),
  giteaInfo: (id: string) => api.get(`/osgames/games/${encodeURIComponent(id)}/gitea-info/`),

  // 分类
  categories: () => api.get<OSGamesCategory[]>('/osgames/categories/'),
  createCategory: (data: Partial<OSGamesCategory>) => api.post<OSGamesCategory>('/osgames/categories/', data),
  updateCategory: (id: string, data: Partial<OSGamesCategory>) => api.put<OSGamesCategory>(`/osgames/categories/${encodeURIComponent(id)}/`, data),
  deleteCategory: (id: string) => api.delete(`/osgames/categories/${encodeURIComponent(id)}/`),

  // 统计
  stats: () => api.get('/osgames/stats/'),

  // 管理员 API
  adminPending: (status?: string) => api.get<OSGamesGame[]>('/osgames/admin/pending/', { params: status ? { status } : {} }),
  adminApprove: (id: string, data?: { note?: string }) => api.post(`/osgames/admin/approve/${encodeURIComponent(id)}/`, data),
  adminReject: (id: string, data?: { reason?: string }) => api.post(`/osgames/admin/reject/${encodeURIComponent(id)}/`, data),
  adminTakedown: (id: string, data?: { reason?: string }) => api.post(`/osgames/admin/takedown/${encodeURIComponent(id)}/`, data),
  adminBadges: (id: string, data: { badges: string[] }) => api.post(`/osgames/admin/badges/${encodeURIComponent(id)}/`, data),

  // Issues（开发者管理自己游戏的反馈）
  gameIssues: (gameId: string) => api.get<GameIssue[]>(`/osgames/issues/`, { params: { game: gameId } }),
  updateIssueStatus: (issueId: number, data: { status: string }) => api.patch(`/osgames/issues/${encodeURIComponent(issueId)}/`, data),
  deleteIssue: (issueId: number) => api.delete(`/osgames/issues/${encodeURIComponent(issueId)}/`),
}

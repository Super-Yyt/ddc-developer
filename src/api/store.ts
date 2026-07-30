import api from './client'

// 分类
export interface StoreCategory {
  id: string
  name: string
  slug: string
  icon: string
  description: string
  app_count: number
}

export interface StoreDownload {
  id: string | null
  version_id: string | null
  version: string
  channel: string
  os: string
  arch: string
  download_url: string
  file_size: number
}

// 商店应用
export interface StoreApp {
  id: string
  name: string
  slug: string
  subtitle: string
  short_description: string
  description: string
  icon_url: string
  cover_url: string
  developer: number
  developer_name: string
  developer_website: string
  developer_email: string
  developer_qq: string
  developer_wechat: string
  developer_contact_custom: string
  support_url: string
  category: string | null
  category_name: string
  category_slug: string
  tags: string[]
  badges: string[]
  download_url: string
  website_url: string
  source_url: string
  platforms: string[]
  min_os_version: string
  file_size: number
  current_version: string
  version_code: number
  use_distribute?: boolean
  software?: string
  version?: string
  software_name?: string
  version_name?: string
  downloads: StoreDownload[]
  price: number
  is_free: boolean
  download_count: number
  view_count: number
  rating_average: number
  rating_count: number
  review_count: number
  screenshots: { id: string; image_url: string; sort_order: number }[]
  user_review: StoreReview | null
  status: string
  rejection_reason: string
  published_at: string
  created_at: string
  updated_at: string
}

// 评论
export interface StoreReview {
  id: string
  user: number
  user_name: string
  user_nickname: string
  user_avatar: string
  rating: number
  title: string
  content: string
  created_at: string
  updated_at: string
}

export const storeApi = {
  // 统计
  stats: () => api.get('/store/stats/'),
  
  // 分类
  categories: () => api.get<StoreCategory[]>('/store/categories/'),
  
  // 应用列表
  apps: (params?: Record<string, string>) => api.get('/store/apps/', { params }),
  
  // 应用详情
  appDetail: (id: string) => api.get<StoreApp>(`/store/apps/${id}/`),
  
  // 精选应用
  featured: () => api.get<StoreApp[]>('/store/featured/'),
  
  // 最新上架
  recent: () => api.get<StoreApp[]>('/store/recent/'),
  
  // 热门应用
  top: () => api.get<StoreApp[]>('/store/top/'),
  
  // 我的应用
  myApps: () => api.get<StoreApp[]>('/store/apps/my_apps/'),
  
  // 创建应用
  createApp: (data: Partial<Omit<StoreApp, 'screenshots'>> & { screenshots?: string[] }) => api.post('/store/apps/', data),
  
  // 更新应用
  updateApp: (id: string, data: Partial<Omit<StoreApp, 'screenshots'>> & { screenshots?: string[] }) => api.put(`/store/apps/${id}/`, data),
  
  // 删除应用
  deleteApp: (id: string) => api.delete(`/store/apps/${id}/`),
  
  // 提交审核
  publishApp: (id: string) => api.post(`/store/apps/${id}/publish/`),
  
  // 撤销审核
  cancelReview: (id: string) => api.post(`/store/apps/${id}/cancel_review/`),
  
  // 下架
  unpublishApp: (id: string) => api.post(`/store/apps/${id}/unpublish/`),
  
  // 下载
  downloadApp: (id: string, download?: Pick<StoreDownload, 'id' | 'version_id'>) => api.post<{ download_url: string; download_count: number; current_version: string }>(`/store/apps/${id}/download/`, download ? { asset: download.id, version: download.version_id } : {}),
  
  // 评论列表
  reviews: (appId: string) => api.get<StoreReview[]>(`/store/apps/${appId}/reviews/`),
  
  // 创建评论
  createReview: (appId: string, data: { rating: number; title?: string; content?: string }) =>
    api.post(`/store/apps/${appId}/reviews/`, data),
  
  // 更新评论
  updateReview: (appId: string, reviewId: string, data: { rating: number; title?: string; content?: string }) =>
    api.put(`/store/apps/${appId}/reviews/${reviewId}/`, data),
  
  // 删除评论
  deleteReview: (appId: string, reviewId: string) => api.delete(`/store/apps/${appId}/reviews/${reviewId}/`),
  
  // 管理员审核
  adminApps: (status?: string) => api.get<StoreApp[]>('/store/admin/pending/', { params: status && status !== 'all' ? { status } : {} }),
  adminApprove: (appId: string, data?: { note?: string }) => api.post(`/store/admin/approve/${appId}/`, data),
  adminReject: (appId: string, data?: { reason?: string }) => api.post(`/store/admin/reject/${appId}/`, data),
  adminTakedown: (appId: string, data?: { reason?: string }) => api.post(`/store/admin/takedown/${appId}/`, data),
  updateAppBadges: (appId: string, data: { badges: string[] }) => api.post(`/store/admin/badges/${appId}/`, data),
  
  // 同步分发版本
  syncVersion: (id: string) => api.post(`/store/apps/${id}/sync_version/`),
  
  // 反馈
  feedbacks: (appId?: string) => api.get('/store/feedbacks/', { params: appId ? { app: appId } : {} }),
  getFeedback: (id: string) => api.get(`/store/feedbacks/${id}/`),
  createFeedback: (data: { app: string; feedback_type: string; title: string; content: string }) =>
    api.post('/store/feedbacks/', data),
  updateFeedback: (id: string, data: { status?: string; developer_reply?: string }) =>
    api.put(`/store/feedbacks/${id}/`, data),
  deleteFeedback: (id: string) => api.delete(`/store/feedbacks/${id}/`),

  // 分类管理 API（管理员）
  categoryAdmin: {
    list: () => api.get<StoreCategory[]>('/store/categories/'),
    create: (data: Partial<StoreCategory>) => api.post<StoreCategory>('/store/categories/', data),
    update: (id: string, data: Partial<StoreCategory>) => api.put<StoreCategory>(`/store/categories/${id}/`, data),
    delete: (id: string) => api.delete(`/store/categories/${id}/`),
  },
}

import api from './client'

export interface GiteaAccount {
  connected: boolean
  gitea_id?: string
  gitea_username?: string
  gitea_connected_at?: string
}

export interface GiteaRepo {
  id: number
  name: string
  full_name: string
  description: string
  html_url: string
  private: boolean
  stars: number
  forks: number
  language: string
}

export const giteaApi = {
  // 获取绑定信息
  getAccount: () => api.get<GiteaAccount>('/accounts/gitea/account/'),

  // 获取授权 URL
  getOAuthUrl: () => api.get<{ auth_url: string; state?: string }>('/accounts/gitea/auth-url/'),

  // OAuth 回调（前端处理完后调用）
  callback: (code: string, state: string) => api.post('/accounts/gitea/callback/', { code, state }),

  // 解绑
  unbind: () => api.post('/accounts/gitea/disconnect/'),

  // 获取仓库列表
  getRepos: () => api.get<GiteaRepo[]>('/accounts/gitea/repos/'),
}

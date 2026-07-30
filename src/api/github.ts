import api from './client'

export interface GitHubAccount {
  github_id: number
  github_login: string
  github_name: string
  github_email: string
  github_avatar: string
  created_at: string
}

export interface GitHubMirror {
  id: string
  name: string
  base_url: string
  is_active: boolean
  priority: number
  created_at: string
}

export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  description: string
  html_url: string
  private: boolean
  updated_at: string
}

export interface GitHubAsset {
  id: number
  name: string
  size: number
  download_count: number
  browser_download_url: string
  content_type: string
}

export interface GitHubRelease {
  id: number
  tag_name: string
  name: string
  body: string
  draft: boolean
  prerelease: boolean
  created_at: string
  published_at: string | null
  assets: GitHubAsset[]
}

export const githubApi = {
  // 获取绑定信息
  getAccount: () => api.get<GitHubAccount | null>('/github/account/'),
  
  // 获取授权 URL
  getOAuthUrl: () => api.get<{auth_url: string}>('/github/oauth/'),
  
  // 解绑
  unbind: () => api.delete('/github/account/unbind/'),
  
  // 获取仓库列表
  getRepos: () => api.get<GitHubRepo[]>('/github/account/repos/'),
  
  // 获取 Release 列表
  getReleases: (repo: string) => api.get<GitHubRelease[]>('/github/account/releases/', { params: { repo } }),
  
  // 加速镜像管理
  getMirrors: () => api.get<GitHubMirror[]>('/github/mirrors/'),
  createMirror: (data: Partial<GitHubMirror>) => api.post<GitHubMirror>('/github/mirrors/', data),
  updateMirror: (id: string, data: Partial<GitHubMirror>) => api.put<GitHubMirror>(`/github/mirrors/${id}/`, data),
  deleteMirror: (id: string) => api.delete(`/github/mirrors/${id}/`),
  
  // 获取加速 URL
  getAcceleratedUrl: (url: string) => api.get('/github/accelerate/', { params: { url } }),
}

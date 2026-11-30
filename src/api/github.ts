import api from './client'

export interface GitHubAccount {
  github_id: number
  github_login: string
  github_name: string
  github_email: string
  github_avatar: string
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
  
  // 获取授权 URL（state 为后端签发的签名值，绑定当前用户）
  getOAuthUrl: () => api.get<{auth_url: string; state: string; redirect_uri: string}>('/github/oauth/'),

  // 回调页拿到 code/state 后调用，由后端校验 state 并完成绑定
  bind: (code: string, state: string) => api.post<{success: boolean; account: GitHubAccount}>('/github/bind/', { code, state }),
  
  // 解绑
  unbind: () => api.delete('/github/account/unbind/'),
  
  // 获取仓库列表
  getRepos: () => api.get<GitHubRepo[]>('/github/account/repos/'),
  
  // 获取 Release 列表
  getReleases: (repo: string) => api.get<GitHubRelease[]>('/github/account/releases/', { params: { repo } }),
}

import api from './client'

// 软件
export interface Software {
  id: string
  name: string
  slug: string
  description?: string
  platforms: string[]
  icon_url?: string
  website_url?: string
  github_repo?: string
  token?: string
  telemetry_token?: string
  announcement_token?: string
  update_token?: string
  version_count: number
  created_at: string
}

// 版本
export interface Version {
  id: string
  software: string
  version: string
  version_code: number
  version_type: 'major' | 'minor' | 'patch'
  channel: string
  channel_name?: string
  title: string
  release_notes?: string
  direct_download_url: string
  file_size: number
  file_hash?: string
  target_os?: string
  target_arch?: string
  status: 'draft' | 'testing' | 'released' | 'deprecated'
  is_ab_test: boolean
  gray_percentage: number
  download_count: number
  created_at: string
  assets?: VersionAsset[]
}

// 版本资源
export interface VersionAsset {
  id?: string
  os: string
  arch: string
  download_url: string
  file_size: number
  file_hash?: string
}

// 渠道
export interface Channel {
  id: string
  software: string
  name: string
  channel_type: string
  description?: string
  access_mode: 'public' | 'invite' | 'authenticated'
  max_testers: number | null
  enrollment_start_at: string | null
  enrollment_end_at: string | null
  tester_count: number
  is_active: boolean
  created_at: string
}

export interface BetaTester {
  id: string
  channel: string
  username: string
  email: string
  status: 'active' | 'revoked'
  joined_at: string
  expires_at: string | null
}

export interface BetaInvite {
  id: string
  channel: string
  email: string
  note: string
  max_uses: number
  used_count: number
  expires_at: string | null
  is_active: boolean
  created_at: string
  code?: string
  redeem_url?: string
}

// 存储后端
export interface StorageBackend {
  id: string
  name: string
  storage_type: 's3' | 'webdav' | 'direct'
  s3_endpoint?: string
  s3_bucket?: string
  s3_region?: string
  s3_path_prefix?: string
  webdav_url?: string
  webdav_username?: string
  webdav_path_prefix?: string
  default_link_type: 'direct' | 'proxy' | 'cdn'
  cdn_domain?: string
  cdn_path_prefix?: string
  has_credentials?: boolean
  is_active: boolean
  created_at: string
}

// 软件成员
export interface MemberPermissions {
  distribute?: boolean
  telemetry?: boolean
  dyconfig?: boolean
}

export type MemberRole = 'owner' | 'admin' | 'developer' | 'viewer' | 'custom'

export interface SoftwareMember {
  id: string
  software: string
  user: number
  username: string
  email: string
  role: MemberRole
  permissions?: MemberPermissions
  joined_at: string
}

// 软件 API
export const softwareApi = {
  list: () => api.get<Software[]>('/distribute/softwares/'),
  get: (id: string) => api.get<Software>(`/distribute/softwares/${id}/`),
  create: (data: Partial<Software>) => api.post<Software>('/distribute/softwares/', data),
  update: (id: string, data: Partial<Software>) => api.put<Software>(`/distribute/softwares/${id}/`, data),
  delete: (id: string) => api.delete(`/distribute/softwares/${id}/`),
  versions: (id: string) => api.get<Version[]>(`/distribute/softwares/${id}/versions/`),
  channels: (id: string) => api.get<Channel[]>(`/distribute/softwares/${id}/channels/`),
  resetToken: (id: string) => api.post<{ success: boolean; token: string; message: string }>(`/distribute/softwares/${id}/reset_token/`),
  resetTelemetryToken: (id: string) => api.post<{ success: boolean; token: string; message: string }>(`/distribute/softwares/${id}/reset_telemetry_token/`),
  resetAnnouncementToken: (id: string) => api.post<{ success: boolean; token: string; message: string }>(`/distribute/softwares/${id}/reset_announcement_token/`),
  resetUpdateToken: (id: string) => api.post<{ success: boolean; token: string; message: string }>(`/distribute/softwares/${id}/reset_update_token/`),
  
  // 成员管理
  members: {
    list: (softwareId: string) => api.get<SoftwareMember[]>(`/distribute/softwares/${softwareId}/members/`),
    add: (softwareId: string, data: { username: string; role: string }) => api.post<SoftwareMember>(`/distribute/softwares/${softwareId}/members/`, data),
    update: (softwareId: string, memberId: string, data: { role: string; permissions?: MemberPermissions }) => api.patch<SoftwareMember>(`/distribute/softwares/${softwareId}/members/`, { member_id: memberId, ...data }),
    remove: (softwareId: string, memberId: string) => api.delete(`/distribute/softwares/${softwareId}/members/`, { data: { member_id: memberId } }),
  }
}

// 版本 API
export interface VersionCreateData extends Partial<Version> {
  channels?: string[]
}

export const versionApi = {
  list: (softwareId: string) => api.get<Version[]>(`/distribute/softwares/${softwareId}/versions/`),
  get: (id: string) => api.get<Version>(`/distribute/versions/${id}/`),
  create: (data: VersionCreateData) => api.post<Version>('/distribute/versions/', data),
  update: (id: string, data: VersionCreateData) => api.put<Version>(`/distribute/versions/${id}/`, data),
  delete: (id: string) => api.delete(`/distribute/versions/${id}/`),
  publish: (id: string) => api.post(`/distribute/versions/${id}/publish/`),
  deprecate: (id: string) => api.post(`/distribute/versions/${id}/deprecate/`),
  setGray: (id: string, data: { percentage: number }) => api.post(`/distribute/versions/${id}/set_gray/`, data),
}

// 渠道 API
export const channelApi = {
  list: (softwareId: string) => api.get<Channel[]>(`/distribute/softwares/${softwareId}/channels/`),
  get: (id: string) => api.get<Channel>(`/distribute/channels/${id}/`),
  create: (data: Partial<Channel>) => api.post<Channel>('/distribute/channels/', data),
  update: (id: string, data: Partial<Channel>) => api.put<Channel>(`/distribute/channels/${id}/`, data),
  delete: (id: string) => api.delete(`/distribute/channels/${id}/`),
  testers: (id: string) => api.get<BetaTester[]>(`/distribute/channels/${id}/testers/`),
  removeTester: (id: string, testerId: string) => api.delete(`/distribute/channels/${id}/testers/${testerId}/`),
  invites: (id: string) => api.get<BetaInvite[]>(`/distribute/channels/${id}/invites/`),
  invite: (id: string, data: { email: string; note?: string; max_uses?: number; expires_at?: string | null }) => api.post<BetaInvite>(`/distribute/channels/${id}/invites/`, data),
  revokeInvite: (id: string, inviteId: string) => api.delete(`/distribute/channels/${id}/invites/${inviteId}/`),
  redeemInvite: (code: string) => api.post<BetaTester>('/distribute/beta/redeem/', { code }),
}

// 存储 API
export const storageApi = {
  list: () => api.get<StorageBackend[]>('/distribute/storages/'),
  get: (id: string) => api.get<StorageBackend>(`/distribute/storages/${id}/`),
  create: (data: Partial<StorageBackend>) => api.post<StorageBackend>('/distribute/storages/', data),
  update: (id: string, data: Partial<StorageBackend>) => api.put<StorageBackend>(`/distribute/storages/${id}/`, data),
  delete: (id: string) => api.delete(`/distribute/storages/${id}/`),
  test: (id: string) => api.post(`/distribute/storages/${id}/test_connection/`),
  files: (id: string, prefix = '') => api.get(`/distribute/storages/${id}/files/`, { params: { prefix } }),
  upload: (id: string, file: File, path = '', name = '', onProgress?: (progressEvent: any) => void) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('path', path)
    if (name) formData.append('name', name)
    return api.post(`/distribute/storages/${id}/upload/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
      onUploadProgress: onProgress
    })
  },
  deleteFile: (id: string, key: string) => api.post(`/distribute/storages/${id}/delete_file/`, { key }),
  createFolder: (id: string, path: string, name: string) => api.post(`/distribute/storages/${id}/create_folder/`, { path, name }),
  rename: (id: string, oldKey: string, newName: string) => api.post(`/distribute/storages/${id}/rename/`, { old_key: oldKey, new_name: newName }),
  generateUrl: (id: string, key: string, linkType?: string, expires = 3600) => 
    api.get<{url: string, expires: number | null}>(`/distribute/storages/${id}/generate_url/`, { params: { key, link_type: linkType, expires } }),
}

// 检查更新 API（公开）
export interface BetaStoreVersion {
  id: string
  version: string
  version_code: number
  title: string
  release_notes: string
  file_size: number
  file_hash: string
  target_os: string
  target_arch: string
  published_at: string
  assets: Array<{ id: string; os: string; arch: string; file_size: number; file_hash: string }>
}

export interface BetaStoreChannel {
  id: string
  software_name: string
  software_description: string
  software_icon_url: string
  name: string
  description: string
  channel_type: string
  latest_version: BetaStoreVersion | null
}

function betaStoreHeaders() {
  return {
    'X-Beta-Store-Token': sessionStorage.getItem('beta_store_token') || '',
    'X-Skip-Auth-Refresh': 'true',
  }
}

export const betaStoreApi = {
  requestCode: (email: string) => api.post('/distribute/beta-store/request-code/', { email }),
  verifyCode: (email: string, code: string) => api.post<{ token: string; expires_at: string }>('/distribute/beta-store/verify-code/', { email, code }),
  accessByInvite: (code: string) => api.post<{ token: string; expires_at: string }>('/distribute/beta-store/invite-access/', { code }),
  list: () => api.get<BetaStoreChannel[]>('/distribute/beta-store/', { headers: betaStoreHeaders() }),
  download: (versionId: string, asset?: string) => api.get<{ url: string; expires_in: number | null }>(`/distribute/beta-store/download/${versionId}/`, { headers: betaStoreHeaders(), params: asset ? { asset } : {} }),
}

export const checkApi = {
  check: (slug: string, params: { version: string, os?: string, arch?: string, channel?: string, user_id?: string }) =>
    api.get(`/distribute/check/${slug}/`, { params }),
}

// 下载加速规则：分发给用户的下载 URL 若以 match 开头，则把该前缀替换为 replacement（按顺序首个命中生效）
// 在更新检查 API / 下载接口 / 内测商店 / 应用商店输出时改写，库里存的 URL 不变
export interface AccelerateRule {
  id: string
  software: string
  match: string
  replacement: string
  priority: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export const accelerateApi = {
  list: (softwareId: string) => api.get<AccelerateRule[]>('/distribute/accelerate-rules/', { params: { software: softwareId } }),
  create: (data: { software: string; match: string; replacement: string; priority?: number }) =>
    api.post<AccelerateRule>('/distribute/accelerate-rules/', data),
  update: (id: string, data: Partial<AccelerateRule>) => api.patch<AccelerateRule>(`/distribute/accelerate-rules/${id}/`, data),
  delete: (id: string) => api.delete(`/distribute/accelerate-rules/${id}/`),
}

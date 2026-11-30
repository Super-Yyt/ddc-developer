import api from './client'

export type LogtoApplicationType = 'Native' | 'SPA' | 'Traditional'

export interface OidcEndpoints {
  issuer: string
  jwks_uri: string
  configuration_endpoint: string
  authorization_endpoint: string
  token_endpoint: string
  userinfo_endpoint: string
  end_session_endpoint: string
}

export interface LogtoApplication {
  app_id: string
  name: string
  description: string
  application_type: LogtoApplicationType
  redirect_uris: string[]
  post_logout_redirect_uris: string[]
  cors_allowed_origins: string[]
  tenant_id: string
  is_third_party: boolean
  entity_id: string
  acs_url: string
  saml_binding: string
  name_id_format: string
  remote_data: Record<string, unknown>
  always_issue_refresh_token: boolean
  rotate_refresh_token: boolean
  refresh_token_ttl_days: number
  backchannel_logout_uri: string
  backchannel_logout_session_required: boolean
  max_allowed_grants: number | null
  user_scopes: string[]
  default_oidc_scopes: string[]
  oidc_endpoints: OidcEndpoints
  user_count: number
  created_at: string
  updated_at: string
}

export interface LogtoApplicationInput {
  name: string
  description: string
  application_type: LogtoApplicationType
  redirect_uris: string[]
  post_logout_redirect_uris: string[]
  cors_allowed_origins: string[]
  entity_id: string
  acs_url: string
  saml_binding: string
  name_id_format: string
  always_issue_refresh_token: boolean
  rotate_refresh_token: boolean
  refresh_token_ttl_days: number
  backchannel_logout_uri: string
  backchannel_logout_session_required: boolean
  max_allowed_grants: number | null
  user_scopes: string[]
}

export interface LogtoApplicationSecret {
  tenantId: string
  applicationId: string
  name: string
  value: string
  createdAt: number
  expiresAt: number | null
}

export interface LogtoApplicationUser {
  logto_user_id: string
  username: string
  primary_email: string
  primary_phone: string
  name: string
  avatar: string
  first_seen_at: string
  last_seen_at: string
  last_synced_at: string
}

export const oauth2Api = {
  list: () => api.get<LogtoApplication[]>('/oauth2/applications/'),
  create: (data: LogtoApplicationInput) => api.post<LogtoApplication>('/oauth2/applications/', data),
  update: (appId: string, data: LogtoApplicationInput) => api.put<LogtoApplication>(`/oauth2/applications/${encodeURIComponent(appId)}/`, data),
  delete: (appId: string) => api.delete(`/oauth2/applications/${encodeURIComponent(appId)}/`),
  refresh: (appId: string) => api.post<LogtoApplication>(`/oauth2/applications/${encodeURIComponent(appId)}/refresh/`),
  secret: (appId: string) => api.post<{ secret: string }>(`/oauth2/applications/${encodeURIComponent(appId)}/secret/`),
  secrets: (appId: string) => api.get<LogtoApplicationSecret[]>(`/oauth2/applications/${encodeURIComponent(appId)}/secrets/`),
  createSecret: (appId: string, data: { name: string; expires_at?: number | null }) => api.post<LogtoApplicationSecret>(`/oauth2/applications/${encodeURIComponent(appId)}/secrets/`, data),
  deleteSecret: (appId: string, name: string) => api.delete(`/oauth2/applications/${encodeURIComponent(appId)}/secrets/`, { data: { name } }),
  users: (appId: string) => api.get<LogtoApplicationUser[]>(`/oauth2/applications/${encodeURIComponent(appId)}/users/`),
  syncUsers: (appId: string) => api.post<{ synced: number; total: number }>(`/oauth2/applications/${encodeURIComponent(appId)}/sync-users/`),
}

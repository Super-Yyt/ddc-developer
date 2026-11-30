<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">OAuth2 应用</h1>
        <p class="text-muted-foreground">创建 Logto 应用并按 App ID 管理应用用户</p>
      </div>
      <Button @click="openCreateDialog"><Plus class="mr-2 h-4 w-4" />创建应用</Button>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <Loader2 class="h-8 w-8 animate-spin text-primary" />
    </div>
    <Card v-else-if="applications.length === 0">
      <CardContent class="py-16 text-center text-muted-foreground">
        <KeyRound class="mx-auto mb-4 h-12 w-12 opacity-50" />
        <p>还没有 OAuth2 应用</p>
      </CardContent>
    </Card>
    <div v-else class="grid gap-4 lg:grid-cols-2">
      <Card v-for="application in applications" :key="application.app_id">
        <CardHeader>
          <div class="flex items-start justify-between gap-4">
            <div>
              <CardTitle>{{ application.name }}</CardTitle>
              <CardDescription class="mt-1">{{ application.description || '暂无描述' }}</CardDescription>
            </div>
            <div class="flex flex-wrap justify-end gap-2">
              <Badge variant="outline">{{ typeName(application.application_type) }}</Badge>
              <Badge :variant="application.is_third_party ? 'default' : 'secondary'">
                {{ application.is_third_party ? '第三方应用' : 'Logto 标准应用' }}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="rounded-md bg-muted p-3">
            <p class="text-xs text-muted-foreground">应用 ID</p>
            <div class="mt-1 flex items-center gap-2">
              <code class="flex-1 break-all text-sm">{{ application.app_id }}</code>
              <Button variant="ghost" size="icon" class="h-8 w-8" @click="copy(application.app_id)">
                <Copy class="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div class="rounded-md border p-3">
            <div class="flex items-center justify-between gap-3">
              <p class="text-sm font-medium">应用密钥</p>
              <Button variant="outline" size="sm" @click="openSecrets(application)"><KeyRound class="mr-2 h-4 w-4" />管理密钥</Button>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">支持多个命名密钥和独立到期时间</p>
          </div>
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div><p class="text-xs text-muted-foreground">租户</p><p class="font-medium">{{ application.tenant_id || '-' }}</p></div>
            <div><p class="text-xs text-muted-foreground">已记录用户</p><p class="font-medium">{{ application.user_count }}</p></div>
          </div>
          <details class="rounded-md border p-3">
            <summary class="cursor-pointer text-sm font-medium">OIDC 端点</summary>
            <div class="mt-3 space-y-3">
              <div v-for="endpoint in endpointRows(application)" :key="endpoint.label">
                <p class="text-xs text-muted-foreground">{{ endpoint.label }}</p>
                <div class="mt-1 flex items-center gap-2">
                  <code class="min-w-0 flex-1 break-all text-xs">{{ endpoint.value }}</code>
                  <Button variant="ghost" size="icon" class="h-8 w-8 shrink-0" @click="copy(endpoint.value)">
                    <Copy class="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </details>
          <div v-if="application.entity_id || application.acs_url" class="space-y-2 rounded-md border p-3 text-sm">
            <div><p class="text-xs text-muted-foreground">实体 ID</p><p class="break-all">{{ application.entity_id }}</p></div>
            <div><p class="text-xs text-muted-foreground">断言消费服务地址</p><p class="break-all">{{ application.acs_url }}</p></div>
          </div>
          <details class="rounded-md border p-3">
            <summary class="cursor-pointer text-sm font-medium">Logto 返回数据</summary>
            <pre class="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-all text-xs text-muted-foreground">{{ formatRemoteData(application.remote_data) }}</pre>
          </details>
          <div class="flex flex-wrap justify-end gap-2">
            <Button variant="outline" size="sm" :disabled="refreshingId === application.app_id" @click="refreshApplication(application)"><RefreshCw :class="['mr-2 h-4 w-4', refreshingId === application.app_id && 'animate-spin']" />刷新</Button>
            <Button variant="outline" size="sm" @click="openUsers(application)"><Users class="mr-2 h-4 w-4" />用户</Button>
            <Button variant="outline" size="sm" @click="openEditDialog(application)"><Edit class="mr-2 h-4 w-4" />编辑</Button>
            <Button variant="ghost" size="sm" class="text-destructive" @click="remove(application)"><Trash2 class="mr-2 h-4 w-4" />删除</Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <Dialog :open="formOpen" @update:open="formOpen = $event">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{{ editing ? '编辑 OAuth2 应用' : '创建 OAuth2 应用' }}</DialogTitle>
          <DialogDescription>应用将同步创建或更新到 Logto</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2"><Label>名称 *</Label><Input v-model="form.name" maxlength="256" /></div>
          <div class="space-y-2"><Label>描述</Label><Textarea v-model="form.description" /></div>
          <div class="space-y-2">
            <Label>应用类型 *</Label>
            <select v-model="form.application_type" :disabled="!!editing" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50">
              <option value="Traditional">传统 Web 应用</option>
              <option value="SPA">单页应用</option>
              <option value="Native">原生应用</option>
            </select>
            <p class="text-xs text-muted-foreground">仅允许创建第三方原生、单页或传统 Web 应用，不允许创建 M2M 应用。</p>
          </div>
          <div class="space-y-2"><Label>回调 URI</Label><Textarea v-model="redirectUris" placeholder="每行一个，例如 https://example.com/callback" /></div>
          <div class="space-y-2"><Label>登出后回调 URI</Label><Textarea v-model="postLogoutRedirectUris" placeholder="每行一个，例如 https://example.com/" /></div>
          <div class="space-y-2"><Label>CORS 来源</Label><Textarea v-model="corsOrigins" placeholder="每行一个，只填写来源，例如 https://example.com" /></div>
          <div class="border-t pt-4 space-y-4">
            <h4 class="font-medium">刷新令牌设置</h4>
            <label class="flex items-center gap-2 text-sm"><input v-model="form.always_issue_refresh_token" type="checkbox" class="h-4 w-4" />总是颁发刷新令牌</label>
            <label class="flex items-center gap-2 text-sm"><input v-model="form.rotate_refresh_token" type="checkbox" class="h-4 w-4" />轮换刷新令牌</label>
            <div class="space-y-2"><Label>刷新令牌有效期（天）</Label><Input v-model.number="form.refresh_token_ttl_days" type="number" min="1" max="3650" /></div>
          </div>
          <div class="border-t pt-4 space-y-4">
            <h4 class="font-medium">后端通道注销</h4>
            <div class="space-y-2"><Label>后端通道注销 URI</Label><Input v-model="form.backchannel_logout_uri" placeholder="https://example.com/backchannel_logout" /></div>
            <label class="flex items-center gap-2 text-sm"><input v-model="form.backchannel_logout_session_required" type="checkbox" class="h-4 w-4" />注销请求包含会话 ID</label>
          </div>
          <div class="border-t pt-4 space-y-4">
            <h4 class="font-medium">同时设备限制</h4>
            <div class="space-y-2"><Label>每个用户允许的同时设备数</Label><Input :model-value="form.max_allowed_grants ?? ''" type="number" min="1" placeholder="留空表示不限制" @update:model-value="form.max_allowed_grants = $event === '' ? null : Number($event)" /></div>
          </div>
          <div class="border-t pt-4 space-y-3">
            <h4 class="font-medium">默认 OIDC 权限</h4>
            <div class="space-y-2 rounded-md border bg-muted/30 p-3">
              <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" checked disabled class="h-4 w-4" />
                <code>openid</code>
                <span class="text-xs text-muted-foreground">OIDC 认证必需，允许访问 ID Token 与 userinfo_endpoint</span>
              </label>
              <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" checked disabled class="h-4 w-4" />
                <code>offline_access</code>
                <span class="text-xs text-muted-foreground">允许获取刷新令牌，用于长期访问或后台任务</span>
              </label>
            </div>
            <p class="text-xs text-muted-foreground">核心 OIDC 权限由平台固定配置，无法修改。</p>
          </div>
          <div class="border-t pt-4 space-y-3">
            <h4 class="font-medium">用户个人资料访问权限</h4>
            <label v-for="scope in scopeOptions" :key="scope.value" class="flex items-center gap-2 text-sm">
              <input v-model="form.user_scopes" type="checkbox" :value="scope.value" class="h-4 w-4" />
              <span>{{ scope.label }}</span>
            </label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">取消</Button>
          <Button :disabled="submitting || !form.name.trim()" @click="submit"><Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />保存</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="secretsOpen" @update:open="secretsOpen = $event">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>{{ selected?.name }} 的应用密钥</DialogTitle>
          <DialogDescription>密钥由 Logto 托管，可在此随时查看与管理，请妥善保管</DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-3">
          <Input v-model="newSecretName" placeholder="密钥名称" />
          <Input v-model="newSecretExpiresAt" type="datetime-local" />
          <Button :disabled="creatingSecret || !newSecretName.trim()" @click="createSecret"><Plus class="mr-2 h-4 w-4" />创建密钥</Button>
        </div>
        <div v-if="secretsLoading" class="flex justify-center py-10"><Loader2 class="h-7 w-7 animate-spin text-primary" /></div>
        <div v-else class="space-y-3">
          <div v-for="secret in secrets" :key="secret.name" class="rounded-lg border p-3">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <p class="font-medium">{{ secret.name }}</p>
                <code class="mt-1 block break-all text-xs">{{ visibleSecretNames[secret.name] ? secret.value : '••••••••••••••••••••••••' }}</code>
                <p class="mt-2 text-xs text-muted-foreground">创建：{{ formatTimestamp(secret.createdAt) }} · 到期：{{ secret.expiresAt ? formatTimestamp(secret.expiresAt) : '永不过期' }}</p>
              </div>
              <div class="flex gap-1">
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="toggleSecretName(secret.name)"><EyeOff v-if="visibleSecretNames[secret.name]" class="h-4 w-4" /><Eye v-else class="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" class="h-8 w-8" @click="copy(secret.value)"><Copy class="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteSecret(secret.name)"><Trash2 class="h-4 w-4" /></Button>
              </div>
            </div>
          </div>
          <p v-if="secrets.length === 0" class="py-8 text-center text-muted-foreground">暂无应用密钥</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog :open="usersOpen" @update:open="usersOpen = $event">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle>{{ selected?.name }} 的用户</DialogTitle>
          <DialogDescription>用户记录按 App ID 隔离，数据来自 Logto 用户和审计日志</DialogDescription>
        </DialogHeader>
        <div class="flex justify-end">
          <Button size="sm" :disabled="syncing" @click="syncUsers"><RefreshCw :class="['mr-2 h-4 w-4', syncing && 'animate-spin']" />同步用户</Button>
        </div>
        <div v-if="usersLoading" class="flex justify-center py-10"><Loader2 class="h-7 w-7 animate-spin text-primary" /></div>
        <div v-else-if="users.length === 0" class="py-10 text-center text-muted-foreground">暂无用户记录，点击同步用户从 Logto 拉取</div>
        <div v-else class="space-y-2">
          <div v-for="user in users" :key="user.logto_user_id" class="flex items-center gap-3 rounded-lg border p-3">
            <img v-if="user.avatar" :src="user.avatar" class="h-10 w-10 rounded-full object-cover" />
            <div v-else class="flex h-10 w-10 items-center justify-center rounded-full bg-muted"><User class="h-5 w-5" /></div>
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ user.name || user.username || user.logto_user_id }}</p>
              <p class="truncate text-xs text-muted-foreground">{{ user.primary_email || user.primary_phone || user.logto_user_id }}</p>
            </div>
            <div class="text-right text-xs text-muted-foreground">
              <p>首次 {{ formatDate(user.first_seen_at) }}</p>
              <p>最近 {{ formatDate(user.last_seen_at) }}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { oauth2Api, type LogtoApplication, type LogtoApplicationInput, type LogtoApplicationSecret, type LogtoApplicationUser } from '@/api/oauth2'
import { Copy, Edit, Eye, EyeOff, KeyRound, Loader2, Plus, RefreshCw, Trash2, User, Users } from 'lucide-vue-next'

const { locale } = useI18n()
const applications = ref<LogtoApplication[]>([])
const refreshingId = ref('')
const secrets = ref<LogtoApplicationSecret[]>([])
const secretsOpen = ref(false)
const secretsLoading = ref(false)
const creatingSecret = ref(false)
const newSecretName = ref('')
const newSecretExpiresAt = ref('')
const visibleSecretNames = ref<Record<string, boolean>>({})
const loading = ref(true)
const submitting = ref(false)
const formOpen = ref(false)
const editing = ref<LogtoApplication | null>(null)
const usersOpen = ref(false)
const usersLoading = ref(false)
const syncing = ref(false)
const selected = ref<LogtoApplication | null>(null)
const users = ref<LogtoApplicationUser[]>([])
const redirectUris = ref('')
const postLogoutRedirectUris = ref('')
const corsOrigins = ref('')
const scopeOptions = [
  { value: 'profile', label: 'profile（基础资料）' },
  { value: 'email', label: 'email（邮箱）' },
  { value: 'phone', label: 'phone（手机号）' },
  { value: 'address', label: 'address（地址）' },
  { value: 'custom_data', label: 'custom_data（自定义数据）' },
  { value: 'identities', label: 'identities（身份信息）' },
  { value: 'roles', label: 'roles（角色）' },
  { value: 'urn:logto:scope:organizations', label: 'organizations（组织）' },
  { value: 'urn:logto:scope:organization_roles', label: 'organization_roles（组织角色）' },
  { value: 'urn:logto:scope:sessions', label: 'sessions（会话）' },
]

function emptyForm(): LogtoApplicationInput {
  return {
    name: '',
    description: '',
    application_type: 'SPA',
    redirect_uris: [],
    post_logout_redirect_uris: [],
    cors_allowed_origins: [],
    entity_id: '',
    acs_url: '',
    saml_binding: '',
    name_id_format: '',
    always_issue_refresh_token: false,
    rotate_refresh_token: true,
    refresh_token_ttl_days: 14,
    backchannel_logout_uri: '',
    backchannel_logout_session_required: false,
    max_allowed_grants: null,
    user_scopes: [],
  }
}

const form = ref<LogtoApplicationInput>(emptyForm())

const lines = (value: string) => value.split('\n').map(item => item.trim()).filter(Boolean)

async function load() {
  loading.value = true
  try { applications.value = (await oauth2Api.list()).data } catch (error: any) { alert(error.response?.data?.detail || '加载应用失败') } finally { loading.value = false }
}

function openCreateDialog() {
  editing.value = null
  form.value = emptyForm()
  redirectUris.value = ''
  postLogoutRedirectUris.value = ''
  corsOrigins.value = ''
  formOpen.value = true
}

function openEditDialog(application: LogtoApplication) {
  editing.value = application
  form.value = {
    name: application.name,
    description: application.description,
    application_type: application.application_type,
    redirect_uris: application.redirect_uris,
    post_logout_redirect_uris: application.post_logout_redirect_uris,
    cors_allowed_origins: application.cors_allowed_origins,
    entity_id: application.entity_id,
    acs_url: application.acs_url,
    saml_binding: application.saml_binding,
    name_id_format: application.name_id_format,
    always_issue_refresh_token: application.always_issue_refresh_token,
    rotate_refresh_token: application.rotate_refresh_token,
    refresh_token_ttl_days: application.refresh_token_ttl_days,
    backchannel_logout_uri: application.backchannel_logout_uri,
    backchannel_logout_session_required: application.backchannel_logout_session_required,
    max_allowed_grants: application.max_allowed_grants,
    user_scopes: [...application.user_scopes],
  }
  redirectUris.value = application.redirect_uris.join('\n')
  postLogoutRedirectUris.value = application.post_logout_redirect_uris.join('\n')
  corsOrigins.value = application.cors_allowed_origins.join('\n')
  formOpen.value = true
}

async function submit() {
  submitting.value = true
  const payload = { ...form.value, redirect_uris: lines(redirectUris.value), post_logout_redirect_uris: lines(postLogoutRedirectUris.value), cors_allowed_origins: lines(corsOrigins.value) }
  try {
    if (editing.value) await oauth2Api.update(editing.value.app_id, payload)
    else await oauth2Api.create(payload)
    formOpen.value = false
    await load()
  } catch (error: any) { alert(error.response?.data?.detail || JSON.stringify(error.response?.data || '保存失败')) } finally { submitting.value = false }
}

async function openSecrets(application: LogtoApplication) {
  selected.value = application
  secretsOpen.value = true
  newSecretName.value = ''
  newSecretExpiresAt.value = ''
  visibleSecretNames.value = {}
  await loadSecrets()
}

async function loadSecrets() {
  if (!selected.value) return
  secretsLoading.value = true
  try { secrets.value = (await oauth2Api.secrets(selected.value.app_id)).data } catch (error: any) { alert(error.response?.data?.detail || '加载密钥失败') } finally { secretsLoading.value = false }
}

async function createSecret() {
  if (!selected.value) return
  creatingSecret.value = true
  try {
    const expiresAt = newSecretExpiresAt.value ? new Date(newSecretExpiresAt.value).getTime() : null
    await oauth2Api.createSecret(selected.value.app_id, { name: newSecretName.value.trim(), expires_at: expiresAt })
    newSecretName.value = ''
    newSecretExpiresAt.value = ''
    await loadSecrets()
  } catch (error: any) { alert(error.response?.data?.detail || JSON.stringify(error.response?.data || '创建密钥失败')) } finally { creatingSecret.value = false }
}

async function deleteSecret(name: string) {
  if (!selected.value || !confirm(`确定删除密钥 ${name} 吗？`)) return
  try {
    await oauth2Api.deleteSecret(selected.value.app_id, name)
    delete visibleSecretNames.value[name]
    await loadSecrets()
  } catch (error: any) {
    const data = error.response?.data
    alert(data?.logto?.message || data?.detail || JSON.stringify(data || '删除密钥失败'))
  }
}

function toggleSecretName(name: string) {
  visibleSecretNames.value[name] = !visibleSecretNames.value[name]
}

async function refreshApplication(application: LogtoApplication) {
  refreshingId.value = application.app_id
  try {
    const refreshed = (await oauth2Api.refresh(application.app_id)).data
    const index = applications.value.findIndex(item => item.app_id === application.app_id)
    if (index >= 0) applications.value[index] = refreshed
  } catch (error: any) { alert(error.response?.data?.detail || '刷新失败') } finally { refreshingId.value = '' }
}

async function remove(application: LogtoApplication) {
  if (!confirm(`确定删除 ${application.name} 吗？Logto 中的应用也会被删除。`)) return
  try { await oauth2Api.delete(application.app_id); await load() } catch (error: any) { alert(error.response?.data?.detail || '删除失败') }
}

async function openUsers(application: LogtoApplication) {
  selected.value = application
  usersOpen.value = true
  await loadUsers()
}

async function loadUsers() {
  if (!selected.value) return
  usersLoading.value = true
  try { users.value = (await oauth2Api.users(selected.value.app_id)).data } catch (error: any) { alert(error.response?.data?.detail || '加载用户失败') } finally { usersLoading.value = false }
}

async function syncUsers() {
  if (!selected.value) return
  syncing.value = true
  try { await oauth2Api.syncUsers(selected.value.app_id); await Promise.all([loadUsers(), load()]) } catch (error: any) { alert(error.response?.data?.detail || '同步用户失败') } finally { syncing.value = false }
}

function endpointRows(application: LogtoApplication) {
  const endpoints = application.oidc_endpoints
  return [
    { label: '发行者端点', value: endpoints.issuer },
    { label: 'JWKS URI', value: endpoints.jwks_uri },
    { label: 'OpenID Provider 配置端点', value: endpoints.configuration_endpoint },
    { label: '授权端点', value: endpoints.authorization_endpoint },
    { label: 'Token 端点', value: endpoints.token_endpoint },
    { label: '用户信息端点', value: endpoints.userinfo_endpoint },
    { label: '会话结束端点', value: endpoints.end_session_endpoint },
  ]
}

function typeName(type: string) { return ({ Native: '原生应用', SPA: '单页应用', Traditional: '传统 Web' } as Record<string, string>)[type] || type }
function formatDate(value: string) { return new Date(value).toLocaleString(locale.value) }
function formatTimestamp(value: number) { return new Date(value).toLocaleString(locale.value) }
function formatRemoteData(value: Record<string, unknown>) { return JSON.stringify(value || {}, null, 2) }
async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    // 非安全上下文或权限被拒时降级为 execCommand
    try {
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      if (!ok) alert('复制失败')
    } catch {
      alert('复制失败')
    }
  }
}

onMounted(load)
</script>

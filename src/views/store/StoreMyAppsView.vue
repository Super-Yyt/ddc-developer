<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">我的应用</h1>
        <p class="text-muted-foreground mt-1">管理你在 Dynamic Store 上架的应用</p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />发布应用
      </Button>
    </div>

    <!-- 应用列表 -->
    <div v-if="loading" class="flex justify-center py-12"><Loader2 class="h-8 w-8 animate-spin" /></div>
    <div v-else-if="error" class="text-center py-12 text-muted-foreground">
      <p class="text-destructive">{{ error }}</p>
      <Button variant="outline" class="mt-4" @click="loadApps()">重试</Button>
    </div>
    <div v-else-if="apps.length === 0" class="text-center py-12 text-muted-foreground">
      <Package class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p>你还没有发布任何应用</p>
      <Button class="mt-4" @click="openCreateDialog"><Plus class="mr-2 h-4 w-4" />发布第一个应用</Button>
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card v-for="app in apps" :key="app.id" class="hover:shadow-md transition-shadow">
        <CardContent class="p-4">
          <div class="flex gap-4">
            <div class="h-14 w-14 rounded-xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img v-if="app.icon_url" :src="app.icon_url" class="w-full h-full object-contain" />
              <Package v-else class="h-7 w-7 text-muted-foreground" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold truncate">{{ app.name }}</h3>
                <Badge :variant="getStatusVariant(app.status)">{{ getStatusName(app.status) }}</Badge>
              </div>
              <p class="text-sm text-muted-foreground truncate">{{ app.short_description }}</p>
              <p class="text-xs text-muted-foreground mt-1">v{{ app.current_version || '-' }} · {{ formatNumber(app.download_count) }} 下载</p>
              <p v-if="app.rejection_reason" class="text-xs text-destructive mt-1 bg-destructive/10 px-2 py-1 rounded">
                {{ app.status === 'rejected' ? '拒绝理由' : '下架理由' }}：{{ app.rejection_reason }}
              </p>
              <!-- 徽章展示 -->
              <div v-if="app.badges?.length" class="flex gap-1 mt-2 flex-wrap">
                <Badge v-if="app.badges.includes('official')" variant="default" class="bg-blue-500 text-[10px] px-1 py-0">官方</Badge>
                <Badge v-if="app.badges.includes('verified')" variant="default" class="bg-green-500 text-[10px] px-1 py-0">认证</Badge>
                <Badge v-if="app.badges.includes('featured')" variant="default" class="bg-purple-500 text-[10px] px-1 py-0">精选</Badge>
                <Badge v-if="app.badges.includes('trending')" variant="default" class="bg-orange-500 text-[10px] px-1 py-0">热门</Badge>
                <Badge v-if="app.badges.includes('new')" variant="default" class="bg-cyan-500 text-[10px] px-1 py-0">新品</Badge>
              </div>
            </div>
          </div>
          <div class="flex gap-2 mt-3 pt-3 border-t">
            <Button variant="outline" size="sm" class="flex-1" @click="editApp(app)">编辑</Button>
            <Button variant="outline" size="sm" class="flex-1" @click="viewFeedbacks(app)">
              <MessageSquare class="mr-1 h-3 w-3" />反馈
            </Button>
            <Button v-if="app.status === 'draft' || app.status === 'rejected' || app.status === 'removed'" size="sm" class="flex-1" :disabled="actingId !== null" @click="publishApp(app)">
              <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />提交审核
            </Button>
            <Button v-if="app.status === 'pending'" variant="outline" size="sm" class="flex-1" :disabled="actingId !== null" @click="cancelReview(app)">
              <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />撤销审核
            </Button>
            <Button v-if="app.status === 'published'" variant="destructive" size="sm" class="flex-1" :disabled="actingId !== null" @click="unpublishApp(app)">
              <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />下架
            </Button>
            <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" :disabled="actingId !== null" @click="deleteApp(app)">
              <Loader2 v-if="actingId === app.id" class="h-4 w-4 animate-spin" />
              <Trash2 v-else class="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 创建/编辑对话框 -->
    <Dialog :open="showDialog" @update:open="(v) => { if (!v) closeDialog() }">
      <DialogContent class="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{{ editingApp ? '编辑应用' : '发布新应用' }}</DialogTitle>
          <DialogDescription>填写应用信息以发布到 Dynamic Store</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>应用名称 *</Label>
              <Input v-model="form.name" placeholder="应用名称" />
            </div>
            <div class="space-y-2">
              <Label>标识 (slug) *</Label>
              <Input v-model="form.slug" placeholder="my-app" :disabled="!!editingApp" />
            </div>
          </div>
          <div class="space-y-2">
            <Label>副标题</Label>
            <Input v-model="form.subtitle" placeholder="一句话介绍" />
          </div>
          <div class="space-y-2">
            <Label>简短描述 *</Label>
            <Input v-model="form.short_description" placeholder="最多 500 字" />
          </div>
          <div class="space-y-2">
            <Label>详细描述</Label>
            <textarea v-model="form.description" class="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="详细介绍应用功能和特点..." />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>分类</Label>
              <select v-model="form.category" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">选择分类</option>
                <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
              </select>
            </div>
            <div class="space-y-2">
              <Label>支持平台</Label>
              <div class="flex flex-wrap gap-2 mt-1">
                <Badge v-for="p in ['windows','macos','linux','android','ios']" :key="p"
                  :variant="form.platforms.includes(p) ? 'default' : 'outline'"
                  class="cursor-pointer" @click="togglePlatform(p)">{{ p }}</Badge>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>图标 URL</Label>
              <Input v-model="form.icon_url" placeholder="https://..." />
            </div>
            <div class="space-y-2">
              <Label>封面图 URL</Label>
              <Input v-model="form.cover_url" placeholder="https://..." />
            </div>
          </div>
          <div class="space-y-2">
            <Label>截图 URL（每行一个）</Label>
            <textarea v-model="screenshotsText" class="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="https://...&#10;https://..." />
          </div>
          <div class="border-t pt-4">
            <h4 class="font-medium mb-3">下载和链接</h4>
            <!-- 关联分发系统 -->
            <div class="flex items-center gap-2 mb-4 p-3 rounded-lg border bg-muted/30">
              <input type="checkbox" id="use-distribute" v-model="form.use_distribute" class="rounded" />
              <Label for="use-distribute" class="cursor-pointer">关联分发系统（下载链接自动从分发版本获取）</Label>
            </div>
            <div v-if="form.use_distribute" class="space-y-4 mb-4 p-3 rounded-lg border">
              <div class="space-y-2">
                <Label>选择软件</Label>
                <select v-model="form.software" @change="onSoftwareChange()" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">选择软件</option>
                  <option v-for="sw in softwares" :key="sw.id" :value="sw.id">{{ sw.name }}</option>
                </select>
                <p v-if="softwaresError" class="text-xs text-destructive">{{ softwaresError }}</p>
              </div>
              <div v-if="form.software && channels.length > 0" class="space-y-2">
                <Label>选择渠道</Label>
                <select v-model="form.channel" @change="onChannelChange()" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">选择渠道</option>
                  <option v-for="ch in channels" :key="ch.id" :value="ch.id">
                    {{ ch.name }} ({{ getChannelTypeName(ch.channel_type) }})
                  </option>
                </select>
              </div>
              <div v-if="form.software && channels.length === 0" class="text-sm" :class="channelsError ? 'text-destructive' : 'text-muted-foreground'">
                {{ channelsError || '该软件暂无渠道，请先在分发模块创建渠道' }}
              </div>
              <div v-if="form.channel && selectedChannelVersion" class="space-y-2">
                <Label>当前渠道最新版本</Label>
                <div class="p-3 rounded-lg bg-muted/50 border text-sm space-y-1">
                  <p><span class="font-medium">版本:</span> {{ selectedChannelVersion.version }}</p>
                  <p><span class="font-medium">标题:</span> {{ selectedChannelVersion.title }}</p>
                  <p><span class="font-medium">状态:</span> {{ selectedChannelVersion.status }}</p>
                  <p><span class="font-medium">下载链接:</span> {{ selectedChannelVersion.direct_download_url || '未设置' }}</p>
                  <p><span class="font-medium">文件大小:</span> {{ formatFileSize(selectedChannelVersion.file_size) }}</p>
                </div>
              </div>
              <div v-if="form.channel && !selectedChannelVersion" class="text-sm" :class="versionError ? 'text-destructive' : 'text-muted-foreground'">
                {{ versionError || '该渠道暂无已发布版本' }}
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>下载链接{{ form.use_distribute ? '（自动填充）' : '' }}</Label>
                <Input v-model="form.download_url" placeholder="https://..." :disabled="form.use_distribute" />
              </div>
              <div class="space-y-2">
                <Label>当前版本{{ form.use_distribute ? '（自动填充）' : '' }}</Label>
                <Input v-model="form.current_version" placeholder="1.0.0" :disabled="form.use_distribute" />
              </div>
              <div class="space-y-2">
                <Label>官网链接</Label>
                <Input v-model="form.website_url" placeholder="https://..." />
              </div>
              <div class="space-y-2">
                <Label>源码链接</Label>
                <Input v-model="form.source_url" placeholder="https://github.com/..." />
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>开发者名称</Label>
              <Input v-model="form.developer_name" placeholder="显示在应用页面的名称" />
            </div>
            <div class="space-y-2">
              <Label>价格（0 为免费）</Label>
              <Input v-model.number="form.price" type="number" step="0.01" />
            </div>
          </div>
          <div class="border-t pt-4">
            <h4 class="font-medium mb-3">联系方式</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>开发者邮箱</Label>
                <Input v-model="form.developer_email" placeholder="email@example.com" />
              </div>
              <div class="space-y-2">
                <Label>QQ</Label>
                <Input v-model="form.developer_qq" placeholder="QQ号码" />
              </div>
              <div class="space-y-2">
                <Label>微信</Label>
                <Input v-model="form.developer_wechat" placeholder="微信号" />
              </div>
              <div class="space-y-2">
                <Label>自定义联系方式</Label>
                <Input v-model="form.developer_contact_custom" placeholder="如 Telegram、Discord、电话等" />
              </div>
              <div class="space-y-2 col-span-2">
                <Label>支持/反馈页面链接</Label>
                <Input v-model="form.support_url" placeholder="https://..." />
              </div>
            </div>
          </div>
          <div class="space-y-2">
            <Label>标签（逗号分隔）</Label>
            <Input v-model="tagsText" placeholder="工具,效率,开发" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeDialog">取消</Button>
          <Button :disabled="submitting" @click="submitForm">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ editingApp ? '保存修改' : '创建应用' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Plus, Package, Loader2, Trash2, MessageSquare } from 'lucide-vue-next'
import { storeApi, type StoreApp, type StoreCategory } from '@/api/store'
import { softwareApi, versionApi, channelApi, type Software, type Version, type Channel } from '@/api/distribute'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const actingId = ref<string | null>(null)
const channelsError = ref('')
const versionError = ref('')
const softwaresError = ref('')
const apps = ref<StoreApp[]>([])
const categories = ref<StoreCategory[]>([])
const softwares = ref<Software[]>([])
const channels = ref<Channel[]>([])
const selectedChannelVersion = ref<Version | null>(null)
const showDialog = ref(false)
const editingApp = ref<StoreApp | null>(null)
const submitting = ref(false)
const screenshotsText = ref('')
const tagsText = ref('')

const form = ref({
  name: '', slug: '', subtitle: '', short_description: '', description: '',
  category: '', tags: [] as string[], icon_url: '', cover_url: '',
  download_url: '', website_url: '', source_url: '',
  platforms: [] as string[], current_version: '', version_code: 0, file_size: 0,
  price: 0, is_free: true, developer_name: '',
  use_distribute: false, software: '' as string, version: '' as string, channel: '' as string,
  developer_email: '', developer_qq: '', developer_wechat: '',
  developer_contact_custom: '', support_url: '',
})

// 统一错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any): string {
  const d = e?.response?.data
  if (typeof d === 'string') return d
  const picked = d?.error || d?.detail
  if (picked) return typeof picked === 'string' ? picked : JSON.stringify(picked)
  if (d && typeof d === 'object') return JSON.stringify(d)
  return e?.message || '请求失败'
}

async function loadSoftwares() {
  try {
    const res = await softwareApi.list()
    softwares.value = res.data
    softwaresError.value = ''
  } catch (e) {
    console.error('加载软件列表失败:', e)
    softwaresError.value = '软件列表加载失败'
  }
}

// keepSelection=true（编辑回填）时不清空 channel/version
async function onSoftwareChange(keepSelection = false) {
  if (!keepSelection) {
    form.value.channel = ''
    form.value.version = ''
  }
  channels.value = []
  selectedChannelVersion.value = null
  channelsError.value = ''
  versionError.value = ''
  if (!form.value.software) return
  try {
    const res = await channelApi.list(form.value.software)
    channels.value = res.data
  } catch (e) {
    console.error('加载渠道失败:', e)
    channelsError.value = '渠道加载失败：' + errMsg(e)
  }
}

// 从版本列表中选出目标版本（未指定则取最新已发布）并回填表单
function applyChannelVersion(versions: Version[], targetVersionId?: string) {
  const channelVersions = versions.filter((v: Version) => v.channel === form.value.channel && v.status === 'released')
  // 按版本代码降序取最新
  channelVersions.sort((a: Version, b: Version) => (b.version_code || 0) - (a.version_code || 0))
  // 指定版本（编辑回填）时只认该版本，找不到则保留表单原值不覆盖
  const target = targetVersionId
    ? channelVersions.find((v: Version) => v.id === targetVersionId)
    : channelVersions[0]
  if (!target) return
  selectedChannelVersion.value = target
  form.value.version = target.id
  // 自动填充
  form.value.download_url = target.direct_download_url || ''
  form.value.current_version = target.version || ''
  form.value.file_size = target.file_size || 0
}

async function onChannelChange(targetVersionId?: string) {
  selectedChannelVersion.value = null
  versionError.value = ''
  if (!form.value.channel) {
    form.value.version = ''
    return
  }
  try {
    // 加载该渠道的最新已发布版本
    const res = await versionApi.list(form.value.software)
    applyChannelVersion(res.data || [], targetVersionId)
  } catch (e) {
    console.error('加载版本失败:', e)
    versionError.value = '版本加载失败：' + errMsg(e)
  }
}

function getChannelTypeName(type: string) {
  return { stable: '稳定通道', beta: '测试通道', nightly: '夜间构建', enterprise: '企业内网' }[type] || type
}

function formatFileSize(bytes: number) {
  if (!bytes) return '-'
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(1) + ' GB'
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB'
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return bytes + ' B'
}

function openCreateDialog() {
  editingApp.value = null
  form.value = { name: '', slug: '', subtitle: '', short_description: '', description: '', category: '', tags: [], icon_url: '', cover_url: '', download_url: '', website_url: '', source_url: '', platforms: [], current_version: '', version_code: 0, file_size: 0, price: 0, is_free: true, developer_name: '', use_distribute: false, software: '', version: '', channel: '', developer_email: '', developer_qq: '', developer_wechat: '', developer_contact_custom: '', support_url: '' }
  screenshotsText.value = ''
  tagsText.value = ''
  channels.value = []
  selectedChannelVersion.value = null
  showDialog.value = true
}

async function editApp(app: StoreApp) {
  editingApp.value = app
  form.value = { name: app.name, slug: app.slug, subtitle: app.subtitle, short_description: app.short_description, description: app.description, category: app.category || '', tags: app.tags || [], icon_url: app.icon_url, cover_url: app.cover_url, download_url: app.download_url, website_url: app.website_url, source_url: app.source_url, platforms: app.platforms || [], current_version: app.current_version, version_code: app.version_code, file_size: app.file_size || 0, price: Number(app.price), is_free: app.is_free, developer_name: app.developer_name, use_distribute: app.use_distribute || false, software: app.software || '', version: app.version || '', channel: (app as any).channel || '', developer_email: app.developer_email || '', developer_qq: app.developer_qq || '', developer_wechat: app.developer_wechat || '', developer_contact_custom: app.developer_contact_custom || '', support_url: app.support_url || '' }
  screenshotsText.value = (app.screenshots || []).map(s => s.image_url).join('\n')
  tagsText.value = (app.tags || []).join(', ')
  channels.value = []
  selectedChannelVersion.value = null
  channelsError.value = ''
  versionError.value = ''
  showDialog.value = true
  // 如果关联了分发系统：加载渠道与版本，把 selectedChannelVersion 回填为 app.version 对应项（不改动 version）
  if (app.software) {
    try {
      const [chRes, verRes] = await Promise.all([channelApi.list(app.software), versionApi.list(app.software)])
      if (editingApp.value?.id !== app.id) return // 对话框已关闭或切换到其他应用
      channels.value = chRes.data
      const versions: Version[] = verRes.data || []
      const current = versions.find((v: Version) => v.id === app.version)
      if (current) {
        form.value.channel = current.channel
        applyChannelVersion(versions, app.version)
      }
    } catch (e) {
      console.error('加载分发信息失败:', e)
      channelsError.value = '渠道加载失败：' + errMsg(e)
    }
  }
}

function closeDialog() { showDialog.value = false; editingApp.value = null }

function togglePlatform(p: string) {
  const idx = form.value.platforms.indexOf(p)
  if (idx >= 0) form.value.platforms.splice(idx, 1)
  else form.value.platforms.push(p)
}

async function submitForm() {
  if (!form.value.name || !form.value.slug || !form.value.short_description) {
    alert('请填写必填项'); return
  }
  submitting.value = true
  try {
    const data = {
      ...form.value,
      tags: tagsText.value ? tagsText.value.split(',').map(t => t.trim()).filter(Boolean) : [],
      screenshots: screenshotsText.value ? screenshotsText.value.split('\n').map(s => s.trim()).filter(Boolean) : [],
      is_free: form.value.price === 0,
    }
    if (editingApp.value) {
      await storeApi.updateApp(editingApp.value.id, data)
    } else {
      await storeApi.createApp(data)
    }
    closeDialog()
    await loadApps()
  } catch (e: any) {
    const errors = e.response?.data
    if (errors) {
      const msgs = Object.entries(errors).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
      alert('保存失败:\n' + msgs)
    } else {
      alert('保存失败: ' + e.message)
    }
  } finally {
    submitting.value = false
  }
}

async function publishApp(app: StoreApp) {
  if (actingId.value) return
  actingId.value = app.id
  try { await storeApi.publishApp(app.id); await loadApps() }
  catch (e: any) { alert('提交失败: ' + errMsg(e)) }
  finally { actingId.value = null }
}

async function cancelReview(app: StoreApp) {
  if (!confirm('确定要撤销审核吗？应用将回到草稿状态。')) return
  if (actingId.value) return
  actingId.value = app.id
  try { await storeApi.cancelReview(app.id); await loadApps() }
  catch (e: any) { alert('撤销失败: ' + errMsg(e)) }
  finally { actingId.value = null }
}

async function unpublishApp(app: StoreApp) {
  if (!confirm('确定要下架吗？')) return
  if (actingId.value) return
  actingId.value = app.id
  try { await storeApi.unpublishApp(app.id); await loadApps() }
  catch (e: any) { alert('下架失败: ' + errMsg(e)) }
  finally { actingId.value = null }
}

async function deleteApp(app: StoreApp) {
  if (!confirm('确定要删除吗？此操作不可恢复。')) return
  if (actingId.value) return
  actingId.value = app.id
  try { await storeApi.deleteApp(app.id); await loadApps() }
  catch (e: any) { alert('删除失败: ' + errMsg(e)) }
  finally { actingId.value = null }
}

// 查看应用反馈
function viewFeedbacks(app: StoreApp) {
  router.push({ name: 'store-feedback-detail', params: { id: app.id } })
}

function getStatusName(s: string) {
  return { draft: '草稿', pending: '审核中', published: '已上架', rejected: '已拒绝', removed: '已下架' }[s] || s
}

function getStatusVariant(s: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { draft: 'secondary', pending: 'outline', published: 'default', rejected: 'destructive', removed: 'destructive' }
  return variants[s] || 'secondary'
}

function formatNumber(num: number) {
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

async function loadApps() {
  loading.value = true
  error.value = ''
  try { const res = await storeApi.myApps(); apps.value = res.data }
  catch (e) {
    console.error('加载应用列表失败:', e)
    error.value = '应用列表加载失败：' + errMsg(e)
  } finally { loading.value = false }
}

onMounted(async () => {
  try {
    const res = await storeApi.categories()
    categories.value = res.data
  } catch (e) {
    console.error('加载分类失败:', e)
  }
  await Promise.all([loadApps(), loadSoftwares()])
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">存储管理</h1>
        <p class="text-muted-foreground">管理 S3、WebDAV 等存储后端</p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />添加存储
      </Button>
    </div>

    <!-- 存储列表 -->
    <Card>
      <CardHeader>
        <CardTitle>存储后端</CardTitle>
        <CardDescription>共 {{ storages.length }} 个存储配置</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="flex justify-center py-8">
          <Loader2 class="h-8 w-8 animate-spin text-primary" />
        </div>
        <div v-else-if="storages.length === 0" class="text-center py-8 text-muted-foreground">
          <HardDriveIcon class="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>还没有存储配置，点击上方按钮添加</p>
        </div>
        <div v-else class="space-y-4">
          <div v-for="storage in storages" :key="storage.id" class="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer" @click="$router.push(`/dashboard/distribute/storages/${storage.id}`)">
            <div class="mt-1">
              <div class="h-10 w-10 rounded-lg flex items-center justify-center" :class="getStorageTypeClass(storage.storage_type)">
                <component :is="getStorageTypeIcon(storage.storage_type)" class="h-5 w-5" :class="getStorageTypeIconClass(storage.storage_type)" />
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span class="font-semibold">{{ storage.name }}</span>
                <Badge :variant="storage.is_active ? 'default' : 'secondary'">
                  {{ storage.is_active ? '启用' : '禁用' }}
                </Badge>
                <Badge variant="outline">{{ getLinkTypeName(storage.default_link_type) }}</Badge>
                <Badge v-if="storage.storage_type !== 'direct'" :variant="storage.has_credentials ? 'secondary' : 'outline'">
                  {{ storage.has_credentials ? '已配置凭据' : '未配置凭据' }}
                </Badge>
              </div>
              <p class="text-sm text-muted-foreground mb-2">{{ getStorageTypeDesc(storage) }}</p>
              <div class="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span v-if="storage.storage_type === 's3'">
                  <Cloud class="h-3 w-3 inline mr-1" />{{ storage.s3_bucket }} @ {{ storage.s3_endpoint || 'AWS S3' }}
                </span>
                <span v-else-if="storage.storage_type === 'webdav'">
                  <Server class="h-3 w-3 inline mr-1" />{{ storage.webdav_url }}
                </span>
                <span v-if="storage.cdn_domain" class="text-primary">
                  <Zap class="h-3 w-3 inline mr-1" />CDN: {{ storage.cdn_domain }}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0" @click.stop>
              <Button variant="outline" size="sm" :disabled="testingId === storage.id" @click="testConnection(storage)">
                <Loader2 v-if="testingId === storage.id" class="mr-2 h-4 w-4 animate-spin" />
                <Signal v-else class="mr-2 h-4 w-4" />{{ testingId === storage.id ? '测试中...' : '测试' }}
              </Button>
              <Button variant="ghost" size="icon" class="h-8 w-8" @click="openEditDialog(storage)">
                <Edit class="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteStorage(storage.id)">
                <Trash2 class="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 创建/编辑对话框 -->
    <Dialog :open="dialogOpen" @update:open="onDialogOpenChange">
      <DialogContent class="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{{ editingStorage ? '编辑存储' : '添加存储' }}</DialogTitle>
          <DialogDescription>配置 S3 或 WebDAV 存储后端</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>存储名称 *</Label>
            <Input v-model="form.name" placeholder="例如：阿里云 OSS" />
          </div>
          <div class="space-y-2">
            <Label>存储类型 *</Label>
            <div class="grid grid-cols-3 gap-2">
              <Button
                v-for="type in storageTypes"
                :key="type.value"
                :variant="form.storage_type === type.value ? 'default' : 'outline'"
                size="sm"
                @click="form.storage_type = type.value"
              >
                {{ type.label }}
              </Button>
            </div>
          </div>

          <!-- S3 配置 -->
          <div v-if="form.storage_type === 's3'" class="border-t pt-4 space-y-4">
            <h4 class="font-medium">S3 配置</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>服务端点</Label>
                <Input v-model="form.s3_endpoint" placeholder="留空使用 AWS S3" />
              </div>
              <div class="space-y-2">
                <Label>区域</Label>
                <Input v-model="form.s3_region" placeholder="us-east-1" />
              </div>
            </div>
            <div class="space-y-2">
              <Label>Bucket 名称 *</Label>
              <Input v-model="form.s3_bucket" placeholder="my-bucket" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>访问密钥</Label>
                <Input v-model="form.s3_access_key" type="password" placeholder="AKIA..." />
                <p v-if="editingStorage" class="text-xs text-muted-foreground">留空则保持不变</p>
              </div>
              <div class="space-y-2">
                <Label>私有密钥</Label>
                <Input v-model="form.s3_secret_key" type="password" placeholder="密钥" />
                <p v-if="editingStorage" class="text-xs text-muted-foreground">留空则保持不变</p>
              </div>
            </div>
            <div class="space-y-2">
              <Label>路径前缀</Label>
              <Input v-model="form.s3_path_prefix" placeholder="releases/" />
              <p class="text-xs text-muted-foreground">文件上传的路径前缀</p>
            </div>
          </div>

          <!-- WebDAV 配置 -->
          <div v-if="form.storage_type === 'webdav'" class="border-t pt-4 space-y-4">
            <h4 class="font-medium">WebDAV 配置</h4>
            <div class="space-y-2">
              <Label>WebDAV URL *</Label>
              <Input v-model="form.webdav_url" placeholder="https://dav.example.com/" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label>用户名</Label>
                <Input v-model="form.webdav_username" placeholder="username" />
              </div>
              <div class="space-y-2">
                <Label>密码</Label>
                <Input v-model="form.webdav_password" type="password" placeholder="密码" />
                <p v-if="editingStorage" class="text-xs text-muted-foreground">留空则保持不变</p>
              </div>
            </div>
            <div class="space-y-2">
              <Label>路径前缀</Label>
              <Input v-model="form.webdav_path_prefix" placeholder="/releases/" />
            </div>
          </div>

          <!-- 链接配置 -->
          <div class="border-t pt-4 space-y-4">
            <h4 class="font-medium">链接配置</h4>
            <div class="space-y-2">
              <Label>默认链接类型</Label>
              <select v-model="form.default_link_type" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="direct">私有桶直链（平台在每次下载时签名，不落库）</option>
                <option value="unsigned">公开直链（无签名，需存储桶公开，永不过期）</option>
                <option value="proxy">平台代理（每次下载时由平台签名，不落库）</option>
                <option value="cdn">CDN 加速（自定义 CDN 域名）</option>
              </select>
            </div>
            <div v-if="form.default_link_type === 'cdn'" class="space-y-4">
              <div class="space-y-2">
                <Label>CDN 域名</Label>
                <Input v-model="form.cdn_domain" placeholder="cdn.example.com" />
                <p class="text-xs text-muted-foreground">不带 https://，系统会自动拼接</p>
              </div>
              <div class="space-y-2">
                <Label>CDN 路径前缀</Label>
                <Input v-model="form.cdn_path_prefix" placeholder="/releases/" />
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <input type="checkbox" id="storage-active" v-model="form.is_active" class="h-4 w-4" />
            <Label for="storage-active">启用此存储</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeDialog">取消</Button>
          <Button :disabled="submitting" @click="submitForm">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ editingStorage ? '保存' : '创建' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { storageApi, type StorageBackend } from '@/api/distribute'
import { Plus, HardDriveIcon, Edit, Trash2, Loader2, Cloud, Server, Signal, Zap } from 'lucide-vue-next'

const storages = ref<StorageBackend[]>([])
const loading = ref(true)
const dialogOpen = ref(false)
const editingStorage = ref<StorageBackend | null>(null)
const submitting = ref(false)
const testingId = ref<string | null>(null)

const storageTypes: Array<{ value: 's3' | 'webdav' | 'direct'; label: string }> = [
  { value: 's3', label: 'S3' },
  { value: 'webdav', label: 'WebDAV' },
  { value: 'direct', label: '直接链接' },
]

const form = ref({
  name: '',
  storage_type: 's3' as 's3' | 'webdav' | 'direct',
  s3_endpoint: '',
  s3_bucket: '',
  s3_access_key: '',
  s3_secret_key: '',
  s3_region: 'us-east-1',
  s3_path_prefix: '',
  webdav_url: '',
  webdav_username: '',
  webdav_password: '',
  webdav_path_prefix: '',
  default_link_type: 'direct' as StorageBackend['default_link_type'],
  cdn_domain: '',
  cdn_path_prefix: '',
  is_active: true,
})

async function loadStorages() {
  loading.value = true
  try {
    const res = await storageApi.list()
    storages.value = res.data
    await nextTick()
  } catch (e: any) {
    console.error('加载存储列表失败:', e)
    storages.value = []
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  editingStorage.value = null
  resetForm()
  dialogOpen.value = true
}

function openEditDialog(storage: StorageBackend) {
  editingStorage.value = storage
  form.value = {
    name: storage.name,
    storage_type: storage.storage_type,
    s3_endpoint: storage.s3_endpoint || '',
    s3_bucket: storage.s3_bucket || '',
    s3_access_key: '',
    s3_secret_key: '',
    s3_region: storage.s3_region || 'us-east-1',
    s3_path_prefix: storage.s3_path_prefix || '',
    webdav_url: storage.webdav_url || '',
    webdav_username: storage.webdav_username || '',
    webdav_password: '',
    webdav_path_prefix: storage.webdav_path_prefix || '',
    default_link_type: storage.default_link_type,
    cdn_domain: storage.cdn_domain || '',
    cdn_path_prefix: storage.cdn_path_prefix || '',
    is_active: storage.is_active,
  }
  dialogOpen.value = true
}

function onDialogOpenChange(val: boolean) {
  dialogOpen.value = val
  if (!val) editingStorage.value = null
}

function closeDialog() {
  dialogOpen.value = false
  editingStorage.value = null
}

function resetForm() {
  form.value = {
    name: '',
    storage_type: 's3',
    s3_endpoint: '',
    s3_bucket: '',
    s3_access_key: '',
    s3_secret_key: '',
    s3_region: 'us-east-1',
    s3_path_prefix: '',
    webdav_url: '',
    webdav_username: '',
    webdav_password: '',
    webdav_path_prefix: '',
    default_link_type: 'direct',
    cdn_domain: '',
    cdn_path_prefix: '',
    is_active: true,
  }
}

async function submitForm() {
  submitting.value = true
  try {
    if (editingStorage.value) {
      // 编辑模式：空凭据字段不提交，避免把已保存的密钥覆盖为空串（后端 allow_blank 会直接写入）
      const { s3_access_key, s3_secret_key, webdav_password, ...rest } = form.value
      const payload = {
        ...rest,
        ...(s3_access_key ? { s3_access_key } : {}),
        ...(s3_secret_key ? { s3_secret_key } : {}),
        ...(webdav_password ? { webdav_password } : {}),
      }
      await storageApi.update(editingStorage.value.id, payload)
    } else {
      await storageApi.create(form.value)
    }
    closeDialog()
    await loadStorages()
  } catch (e: any) {
    const detail = e.response?.data
    if (detail && typeof detail === 'object') {
      const msgs = Object.entries(detail).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
      alert('保存失败:\n' + msgs)
    } else {
      alert('保存失败: ' + (e.message || '未知错误'))
    }
  } finally {
    submitting.value = false
  }
}

async function testConnection(storage: StorageBackend) {
  if (testingId.value) return
  testingId.value = storage.id
  try {
    const res = await storageApi.test(storage.id)
    alert(res.data.message || '连接成功')
  } catch (e: any) {
    const d = e.response?.data
    alert('连接失败: ' + (d?.message || d?.error || d?.detail || (typeof d === 'object' ? JSON.stringify(d) : e.message)))
  } finally {
    testingId.value = null
  }
}

async function deleteStorage(id: string) {
  if (!confirm('确定要删除这个存储配置吗？')) return
  try {
    await storageApi.delete(id)
  } catch (e: any) {
    const d = e.response?.data
    alert('删除失败: ' + (d?.error || d?.detail || (typeof d === 'object' ? JSON.stringify(d) : e.message)))
    return
  }
  await loadStorages()
}

function getStorageTypeClass(type: string) {
  const map: Record<string, string> = { s3: 'bg-orange-100', webdav: 'bg-blue-100', direct: 'bg-green-100' }
  return map[type] || 'bg-gray-100'
}

function getStorageTypeIcon(type: string) {
  const map: Record<string, any> = { s3: Cloud, webdav: Server, direct: Zap }
  return map[type] || HardDriveIcon
}

function getStorageTypeIconClass(type: string) {
  const map: Record<string, string> = { s3: 'text-orange-600', webdav: 'text-blue-600', direct: 'text-green-600' }
  return map[type] || 'text-gray-600'
}

function getStorageTypeDesc(storage: StorageBackend) {
  if (storage.storage_type === 's3') return `S3 兼容存储 - ${storage.s3_bucket}`
  if (storage.storage_type === 'webdav') return 'WebDAV 存储'
  return '直接链接模式'
}

function getLinkTypeName(type: string) {
  const map: Record<string, string> = { 
    direct: '直接链接(签名)', 
    unsigned: '直接链接(无签名)', 
    proxy: '平台代理', 
    cdn: 'CDN加速' 
  }
  return map[type] || type
}

onMounted(loadStorages)
</script>

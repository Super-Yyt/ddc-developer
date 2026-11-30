<template>
  <div class="space-y-6">
    <!-- 面包屑 -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground">
      <span class="cursor-pointer hover:text-foreground" @click="$router.push('/dashboard/distribute/storages')">存储管理</span>
      <ChevronRight class="h-4 w-4" />
      <span class="font-medium text-foreground">{{ storage?.name }}</span>
    </div>

    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="h-16 w-16 rounded-xl flex items-center justify-center" :class="getStorageTypeClass(storage?.storage_type)">
          <component :is="getStorageTypeIcon(storage?.storage_type)" class="h-8 w-8" :class="getStorageTypeIconClass(storage?.storage_type)" />
        </div>
        <div>
          <h1 class="text-3xl font-bold tracking-tight">{{ storage?.name }}</h1>
          <p class="text-muted-foreground">{{ getStorageTypeDesc(storage) }}</p>
        </div>
      </div>
      <div v-if="!loadError" class="flex gap-2">
        <Button variant="outline" @click="showEditDialog = true">
          <Edit class="mr-2 h-4 w-4" />编辑
        </Button>
        <Button @click="showUploadDialog = true">
          <Upload class="mr-2 h-4 w-4" />上传文件
        </Button>
      </div>
    </div>

    <!-- 加载失败 -->
    <Card v-if="loadError">
      <CardContent class="py-12 text-center">
        <p class="text-destructive mb-4 whitespace-pre-wrap break-all">{{ loadError }}</p>
        <Button variant="outline" @click="router.push({ name: 'storages' })">返回存储列表</Button>
      </CardContent>
    </Card>

    <!-- 基本信息 -->
    <Card v-if="!loadError">
      <CardHeader>
        <CardTitle>存储配置</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p class="text-muted-foreground">类型</p>
            <p class="font-medium">{{ getStorageTypeLabel(storage?.storage_type) }}</p>
          </div>
          <div>
            <p class="text-muted-foreground">默认链接</p>
            <p class="font-medium">{{ getLinkTypeName(storage?.default_link_type) }}</p>
          </div>
          <div v-if="storage?.cdn_domain">
            <p class="text-muted-foreground">CDN 域名</p>
            <p class="font-medium">{{ storage.cdn_domain }}</p>
          </div>
          <div>
            <p class="text-muted-foreground">状态</p>
            <Badge :variant="storage?.is_active ? 'default' : 'secondary'">
              {{ storage?.is_active ? '启用' : '禁用' }}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 文件浏览器 -->
    <Card v-if="!loadError">
      <CardHeader class="flex flex-row items-center justify-between">
        <div>
          <CardTitle>文件管理</CardTitle>
          <CardDescription v-if="currentPath">路径: {{ currentPath || '/' }}</CardDescription>
        </div>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="showCreateFolderDialog = true">
            <FolderPlus class="mr-2 h-4 w-4" />新建文件夹
          </Button>
          <Button v-if="currentPath" variant="outline" size="sm" @click="goUp">
            <ArrowUp class="mr-2 h-4 w-4" />上级目录
          </Button>
          <Button variant="outline" size="sm" @click="refreshFiles">
            <RefreshCw class="mr-2 h-4 w-4" :class="{ 'animate-spin': loadingFiles }" />刷新
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="loadingFiles" class="flex justify-center py-8">
          <Loader2 class="h-8 w-8 animate-spin text-primary" />
        </div>
        <div v-else-if="files.length === 0" class="text-center py-8 text-muted-foreground">
          <FolderOpen class="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>当前目录为空</p>
        </div>
        <div v-else class="border rounded-lg overflow-hidden">
          <table class="w-full text-sm">
            <thead class="bg-muted">
              <tr>
                <th class="px-4 py-3 text-left font-medium">文件名</th>
                <th class="px-4 py-3 text-left font-medium">大小</th>
                <th class="px-4 py-3 text-left font-medium">修改时间</th>
                <th class="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              <tr v-for="file in files" :key="file.key" class="hover:bg-muted/50">
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2">
                    <Folder v-if="file.is_directory" class="h-4 w-4 text-blue-500" />
                    <File v-else class="h-4 w-4 text-gray-500" />
                    <span v-if="file.is_directory" class="cursor-pointer hover:text-primary" @click="enterDirectory(file.path)">
                      {{ file.name }}
                    </span>
                    <span v-else>{{ file.name }}</span>
                  </div>
                </td>
                <td class="px-4 py-3 text-muted-foreground">{{ file.size_formatted }}</td>
                <td class="px-4 py-3 text-muted-foreground">{{ formatDate(file.last_modified) }}</td>
                <td class="px-4 py-3 text-right">
                  <div class="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" class="h-8 w-8" @click="openRenameDialog(file)" title="重命名">
                      <Pencil class="h-4 w-4" />
                    </Button>
                    <Button v-if="!file.is_directory" variant="ghost" size="icon" class="h-8 w-8" @click="copyLink(file)" title="复制链接">
                      <Link class="h-4 w-4" />
                    </Button>
                    <Button v-if="!file.is_directory" variant="ghost" size="icon" class="h-8 w-8" @click="selectForVersion(file)" title="用于发版">
                      <Package class="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteFile(file)" title="删除">
                      <Trash2 class="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- 编辑对话框 -->
    <Dialog :open="showEditDialog" @update:open="(v) => { if (!v) showEditDialog = false }">
      <DialogContent class="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>编辑存储</DialogTitle>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>存储名称</Label>
            <Input v-model="editForm.name" />
          </div>
          <div class="space-y-2">
            <Label>默认链接类型</Label>
            <select v-model="editForm.default_link_type" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="direct">私有桶直链（每次下载时签名）</option>
              <option value="unsigned">公开直链（无签名，需桶公开）</option>
              <option value="proxy">平台代理（每次下载时签名）</option>
              <option value="cdn">CDN 加速</option>
            </select>
          </div>
          <div v-if="editForm.default_link_type === 'cdn'" class="space-y-2">
            <Label>CDN 域名</Label>
            <Input v-model="editForm.cdn_domain" placeholder="cdn.example.com" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showEditDialog = false">取消</Button>
          <Button :disabled="submitting" @click="saveStorage">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 上传对话框 -->
    <Dialog :open="showUploadDialog" @update:open="(v) => { if (!v) cancelUpload() }">
      <DialogContent class="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>上传文件</DialogTitle>
          <DialogDescription>上传文件到当前目录: {{ currentPath || '/' }}</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="border-2 border-dashed border-muted rounded-lg p-8 text-center">
            <input
              ref="fileInput"
              type="file"
              class="hidden"
              @change="onFileSelected"
            />
            <div v-if="!selectedFile" @click="fileInput?.click()" class="cursor-pointer">
              <Upload class="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p class="text-muted-foreground">点击选择文件</p>
            </div>
            <div v-else class="text-left">
              <div class="flex items-center gap-2 mb-2">
                <File class="h-5 w-5" />
                <span class="font-medium">{{ selectedFile.name }}</span>
              </div>
              <p class="text-sm text-muted-foreground">{{ formatFileSize(selectedFile.size) }}</p>
              <Button variant="ghost" size="sm" class="mt-2" @click="reselectFile">
                重新选择
              </Button>
            </div>
          </div>
          <div class="space-y-2">
            <Label>自定义文件名（可选）</Label>
            <Input v-model="uploadFileName" placeholder="留空使用原文件名" />
          </div>
          <div v-if="uploadProgress > 0 || uploading" class="space-y-3 p-4 bg-muted/50 rounded-lg">
            <div class="flex justify-between items-center text-sm">
              <span class="font-medium text-foreground">上传进度</span>
              <div class="flex items-center gap-3">
                <span v-if="uploadSpeed" class="text-primary font-mono text-xs font-semibold">{{ uploadSpeed }}</span>
                <span class="font-bold text-primary">{{ uploadProgress }}%</span>
              </div>
            </div>
            <div class="h-2.5 bg-secondary rounded-full overflow-hidden">
              <div
                class="h-full bg-primary transition-all duration-300 ease-out rounded-full"
                :style="{ width: uploadProgress + '%' }"
              />
            </div>
            <div v-if="selectedFile && uploadLoaded > 0" class="flex justify-between text-xs text-muted-foreground">
              <span>已上传: {{ formatFileSize(uploadLoaded) }} / {{ formatFileSize(selectedFile.size) }}</span>
              <span>{{ Math.round((uploadLoaded / selectedFile.size) * 100) }}%</span>
            </div>
            <div v-if="uploadProgress === 100 && uploading" class="text-center text-sm text-primary font-medium">
              ✓ 上传完成，正在处理...
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="cancelUpload">{{ uploading ? '取消上传' : '取消' }}</Button>
          <Button :disabled="!selectedFile || uploading" @click="uploadFile">
            <Loader2 v-if="uploading" class="mr-2 h-4 w-4 animate-spin" />
            上传
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 创建文件夹对话框 -->
    <Dialog :open="showCreateFolderDialog" @update:open="(v) => { if (!v) showCreateFolderDialog = false }">
      <DialogContent class="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>新建文件夹</DialogTitle>
          <DialogDescription>在当前目录创建新文件夹</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>文件夹名称</Label>
            <Input v-model="newFolderName" placeholder="输入文件夹名称" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showCreateFolderDialog = false">取消</Button>
          <Button :disabled="!newFolderName || creatingFolder" @click="createFolder">
            <Loader2 v-if="creatingFolder" class="mr-2 h-4 w-4 animate-spin" />
            创建
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 重命名对话框 -->
    <Dialog :open="showRenameDialog" @update:open="(v) => { if (!v) closeRenameDialog() }">
      <DialogContent class="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>重命名</DialogTitle>
          <DialogDescription>重命名文件或文件夹</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>新名称</Label>
            <Input v-model="renameNewName" placeholder="输入新名称" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeRenameDialog">取消</Button>
          <Button :disabled="!renameNewName || renaming" @click="renameFile">
            <Loader2 v-if="renaming" class="mr-2 h-4 w-4 animate-spin" />
            确认
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 选择文件用于发版对话框 -->
    <Dialog :open="!!selectedFileForVersion" @update:open="(v) => { if (!v) selectedFileForVersion = null }">
      <DialogContent class="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>用于版本发布</DialogTitle>
          <DialogDescription>选择链接类型并生成下载链接</DialogDescription>
        </DialogHeader>
        <div v-if="selectedFileForVersion" class="space-y-4 py-4">
          <div class="p-4 bg-muted rounded-lg">
            <p class="font-medium">{{ selectedFileForVersion.name }}</p>
            <p class="text-sm text-muted-foreground">{{ selectedFileForVersion.size_formatted }}</p>
          </div>
          <div class="space-y-2">
            <Label>链接类型</Label>
            <select v-model="linkTypeForVersion" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="direct">私有桶直链（平台在每次下载时签名，不落库）</option>
              <option value="unsigned">公开直链（无签名，需存储桶公开，永不过期）</option>
              <option value="proxy">平台代理（每次下载时由平台签名，不落库）</option>
              <option value="cdn" v-if="storage?.cdn_domain">CDN 加速（{{ storage.cdn_domain }}）</option>
            </select>
          </div>
          <div v-if="generatedUrl" class="space-y-2">
            <Label>生成的链接</Label>
            <code class="block p-3 bg-muted rounded-lg text-sm break-all">{{ generatedUrl }}</code>
            <Button variant="outline" size="sm" class="w-full" @click="copyGeneratedUrl">
              <Copy class="mr-2 h-4 w-4" />复制链接
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="selectedFileForVersion = null">取消</Button>
          <Button @click="generateLinkForVersion" :disabled="generatingUrl">
            <Loader2 v-if="generatingUrl" class="mr-2 h-4 w-4 animate-spin" />
            生成链接
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { storageApi, type StorageBackend } from '@/api/distribute'
import {
  ChevronRight, Edit, Upload, ArrowUp, RefreshCw, Loader2,
  FolderOpen, Folder, File, Link, Package, Trash2,
  Cloud, Server, Zap, Copy, FolderPlus, Pencil
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const storageId = route.params.id as string

const storage = ref<StorageBackend | null>(null)
const loadError = ref('')
const files = ref<any[]>([])
const currentPath = ref('')
const loadingFiles = ref(false)
const showEditDialog = ref(false)
const showUploadDialog = ref(false)
const submitting = ref(false)

const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const uploadFileName = ref('')
const uploading = ref(false)
let uploadSeq = 0
const uploadProgress = ref(0)
const uploadSpeed = ref('')
const uploadLoaded = ref(0)

// 创建文件夹
const showCreateFolderDialog = ref(false)
const newFolderName = ref('')
const creatingFolder = ref(false)

// 重命名
const showRenameDialog = ref(false)
const renameFileItem = ref<any | null>(null)
const renameNewName = ref('')
const renaming = ref(false)

const selectedFileForVersion = ref<any | null>(null)
const linkTypeForVersion = ref('direct')
const generatedUrl = ref('')
const generatingUrl = ref(false)

const editForm = ref({
  name: '',
  default_link_type: 'direct' as StorageBackend['default_link_type'],
  cdn_domain: '',
})

async function loadStorage() {
  try {
    const res = await storageApi.get(storageId)
    storage.value = res.data
    editForm.value = {
      name: res.data.name,
      default_link_type: res.data.default_link_type,
      cdn_domain: res.data.cdn_domain || '',
    }
  } catch (e: any) {
    loadError.value = '加载存储失败: ' + errMsg(e, '未知错误')
  }
}

let filesSeq = 0
async function loadFiles() {
  // 请求序号：只接受最后一次发起的响应，避免快速切换目录时旧响应覆盖新数据
  const seq = ++filesSeq
  loadingFiles.value = true
  try {
    const res = await storageApi.files(storageId, currentPath.value)
    if (seq !== filesSeq) return
    files.value = res.data.files
  } catch (e: any) {
    if (seq !== filesSeq) return
    files.value = []
    alert('加载文件失败: ' + errMsg(e, '未知错误'))
  } finally {
    if (seq === filesSeq) loadingFiles.value = false
  }
}

function refreshFiles() {
  loadFiles()
}

function enterDirectory(path: string) {
  currentPath.value = path
  loadFiles()
}

function goUp() {
  const parts = currentPath.value.split('/').filter(Boolean)
  parts.pop()
  currentPath.value = parts.join('/')
  loadFiles()
}

async function saveStorage() {
  if (!storage.value) return
  submitting.value = true
  try {
    // PUT 需携带后端 required 的 storage_type；is_active 一并回传避免被默认值覆盖
    await storageApi.update(storageId, {
      ...editForm.value,
      storage_type: storage.value.storage_type,
      is_active: storage.value.is_active,
    })
    showEditDialog.value = false
    await loadStorage()
  } catch (e: any) {
    alert('保存失败: ' + errMsg(e, '未知错误'))
  } finally {
    submitting.value = false
  }
}

function onFileSelected(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.files && target.files[0]) {
    selectedFile.value = target.files[0]
  }
}

function reselectFile() {
  selectedFile.value = null
  // 必须清空 input.value，否则再次选择同一文件不会触发 change 事件
  if (fileInput.value) fileInput.value.value = ''
}

function resetUploadState() {
  selectedFile.value = null
  uploadFileName.value = ''
  uploadProgress.value = 0
  uploadSpeed.value = ''
  uploadLoaded.value = 0
  if (fileInput.value) fileInput.value.value = ''
}

function cancelUpload() {
  // 使当前上传的进度/结果失效（storageApi.upload 未暴露 signal，请求本身无法中止），
  // 完成后不再刷新列表或弹出提示；UI 立即恢复初始状态
  uploadSeq++
  uploading.value = false
  showUploadDialog.value = false
  resetUploadState()
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

async function uploadFile() {
  if (!selectedFile.value) return
  // 上传序号：取消（cancelUpload）或新一轮上传会使旧请求的进度/结果失效
  const seq = ++uploadSeq
  uploading.value = true
  uploadProgress.value = 0
  uploadSpeed.value = ''
  uploadLoaded.value = 0
  
  let lastTime = Date.now()
  let lastLoaded = 0
  
  try {
    await storageApi.upload(
      storageId,
      selectedFile.value,
      currentPath.value,
      uploadFileName.value,
      (progressEvent: any) => {
        if (seq !== uploadSeq) return
        if (progressEvent.total) {
          const now = Date.now()
          const timeDiff = (now - lastTime) / 1000
          
          uploadProgress.value = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          uploadLoaded.value = progressEvent.loaded
          
          if (timeDiff > 0.5) {
            const speedDiff = progressEvent.loaded - lastLoaded
            const speedBytesPerSecond = speedDiff / timeDiff
            uploadSpeed.value = formatFileSize(speedBytesPerSecond) + '/s'
            lastTime = now
            lastLoaded = progressEvent.loaded
          }
        }
      }
    )
    if (seq !== uploadSeq) return
    showUploadDialog.value = false
    resetUploadState()
    await loadFiles()
  } catch (e: any) {
    if (seq === uploadSeq) alert('上传失败: ' + (e.response?.data?.error || e.message))
  } finally {
    if (seq === uploadSeq) uploading.value = false
    setTimeout(() => {
      if (seq !== uploadSeq) return
      uploadProgress.value = 0
      uploadSpeed.value = ''
      uploadLoaded.value = 0
    }, 2000)
  }
}

async function createFolder() {
  if (!newFolderName.value) return
  creatingFolder.value = true
  try {
    await storageApi.createFolder(storageId, currentPath.value, newFolderName.value)
    showCreateFolderDialog.value = false
    newFolderName.value = ''
    await loadFiles()
  } catch (e: any) {
    alert('创建文件夹失败: ' + (e.response?.data?.error || e.message))
  } finally {
    creatingFolder.value = false
  }
}

function openRenameDialog(file: any) {
  renameFileItem.value = file
  renameNewName.value = file.name
  showRenameDialog.value = true
}

function closeRenameDialog() {
  showRenameDialog.value = false
  renameFileItem.value = null
  renameNewName.value = ''
}

async function renameFile() {
  if (!renameFileItem.value || !renameNewName.value) return
  renaming.value = true
  try {
    await storageApi.rename(storageId, renameFileItem.value.key, renameNewName.value)
    closeRenameDialog()
    await loadFiles()
  } catch (e: any) {
    alert('重命名失败: ' + (e.response?.data?.error || e.message))
  } finally {
    renaming.value = false
  }
}

async function deleteFile(file: any) {
  const confirmMsg = file.is_directory 
    ? `确定要删除文件夹 "${file.name}" 吗？\n\n⚠️ 这将删除该文件夹及其所有内容（包括所有子文件和子文件夹），此操作不可恢复！`
    : `确定要删除 ${file.name} 吗？`
  
  if (!confirm(confirmMsg)) return
  try {
    await storageApi.deleteFile(storageId, file.key)
    await loadFiles()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.error || e.message))
  }
}

async function copyLink(file: any) {
  try {
    const res = await storageApi.generateUrl(storageId, file.key, storage.value?.default_link_type)
    await navigator.clipboard.writeText(res.data.url)
    alert('链接已复制')
  } catch (e: any) {
    alert('生成链接失败: ' + (e.response?.data?.error || e.message))
  }
}

function selectForVersion(file: any) {
  selectedFileForVersion.value = file
  linkTypeForVersion.value = storage.value?.default_link_type || 'direct'
  generatedUrl.value = ''
}

async function generateLinkForVersion() {
  if (!selectedFileForVersion.value) return
  generatingUrl.value = true
  try {
    const res = await storageApi.generateUrl(storageId, selectedFileForVersion.value.key, linkTypeForVersion.value, 86400)
    generatedUrl.value = res.data.url
  } catch (e: any) {
    alert('生成链接失败: ' + (e.response?.data?.error || e.message))
  } finally {
    generatingUrl.value = false
  }
}

function copyGeneratedUrl() {
  navigator.clipboard.writeText(generatedUrl.value)
  alert('链接已复制')
}

// 统一错误文案：error || detail || (对象则 JSON.stringify) || e.message
function errMsg(e: any, fallback: string) {
  const d = e.response?.data
  if (typeof d === 'string' && d) return d
  if (d && typeof d === 'object') {
    const msg = d.error || d.detail
    if (msg) return typeof msg === 'string' ? msg : JSON.stringify(msg)
    return JSON.stringify(d)
  }
  return e.message || fallback
}

function getStorageTypeClass(type?: string) {
  const map: Record<string, string> = { s3: 'bg-orange-100', webdav: 'bg-blue-100', direct: 'bg-green-100' }
  return map[type || ''] || 'bg-gray-100'
}

function getStorageTypeIcon(type?: string) {
  const map: Record<string, any> = { s3: Cloud, webdav: Server, direct: Zap }
  return map[type || ''] || Cloud
}

function getStorageTypeIconClass(type?: string) {
  const map: Record<string, string> = { s3: 'text-orange-600', webdav: 'text-blue-600', direct: 'text-green-600' }
  return map[type || ''] || 'text-gray-600'
}

function getStorageTypeLabel(type?: string) {
  const map: Record<string, string> = { s3: 'S3 兼容存储', webdav: 'WebDAV', direct: '直接链接' }
  return map[type || ''] || type
}

function getStorageTypeDesc(storage: StorageBackend | null) {
  if (!storage) return ''
  if (storage.storage_type === 's3') return `S3 - ${storage.s3_bucket}`
  if (storage.storage_type === 'webdav') return 'WebDAV 存储'
  return '直接链接模式'
}

function getLinkTypeName(type?: string) {
  const map: Record<string, string> = { 
    direct: '直接链接(签名)', 
    unsigned: '直接链接(无签名)', 
    proxy: '平台代理', 
    cdn: 'CDN加速' 
  }
  return map[type || ''] || type
}

function formatDate(date?: string) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(async () => {
  await loadStorage()
  await loadFiles()
})
</script>

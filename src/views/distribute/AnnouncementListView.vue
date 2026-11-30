<template>
  <div class="flex gap-6 h-[calc(100vh-120px)]">
    <!-- 左侧：软件选择列表 -->
    <Card class="w-72 flex-shrink-0 overflow-hidden flex flex-col">
      <CardHeader class="pb-3">
        <CardTitle class="text-base">选择软件</CardTitle>
      </CardHeader>
      <CardContent class="flex-1 overflow-y-auto p-0">
        <div v-if="loadingSoftwares" class="flex items-center justify-center py-8">
          <Loader2 class="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
        <div v-else-if="softwares.length === 0" class="text-center py-8 text-muted-foreground text-sm px-4">
          <Package class="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p>暂无软件</p>
        </div>
        <div v-else class="space-y-1 p-2">
          <div
            v-for="software in softwares"
            :key="software.id"
            :class="[
              'flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer transition-colors',
              selectedSoftwareId === software.id
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            ]"
            @click="selectSoftware(software.id)"
          >
            <div class="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package class="h-4 w-4" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-medium text-sm truncate">{{ software.name }}</p>
              <p class="text-xs opacity-70 truncate">{{ software.slug }}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 右侧：公告列表 -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- 头部 -->
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-xl font-semibold">
            {{ selectedSoftware ? selectedSoftware.name + ' - 公告管理' : '公告管理' }}
          </h2>
          <p class="text-sm text-muted-foreground">
            {{ selectedSoftware ? '管理该软件的公告推送' : '请从左侧选择一个软件' }}
          </p>
        </div>
        <Button :disabled="!selectedSoftwareId" @click="openCreateDialog">
          <Plus class="mr-2 h-4 w-4" />创建公告
        </Button>
      </div>

      <!-- 公告列表 -->
      <Card class="flex-1 overflow-hidden flex flex-col">
        <CardContent class="flex-1 overflow-y-auto p-4">
          <div v-if="loadingAnnouncements" class="flex items-center justify-center py-12">
            <Loader2 class="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
          <div v-else-if="!selectedSoftwareId" class="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Megaphone class="h-12 w-12 mb-4 opacity-50" />
            <p>请从左侧选择一个软件来管理公告</p>
          </div>
          <div v-else-if="announcements.length === 0" class="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Megaphone class="h-12 w-12 mb-4 opacity-50" />
            <p>暂无公告</p>
            <p class="text-sm mt-1">点击"创建公告"按钮添加第一条公告</p>
          </div>
          <div v-else class="space-y-3">
            <Card
              v-for="announcement in announcements"
              :key="announcement.id"
              class="overflow-hidden"
            >
              <CardContent class="p-4">
                <div class="flex items-start justify-between gap-4">
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-2">
                      <Badge :variant="getTypeBadgeVariant(announcement.announcement_type)">
                        {{ getTypeLabel(announcement.announcement_type) }}
                      </Badge>
                      <Badge :variant="getStatusBadgeVariant(announcement.status)">
                        {{ getStatusLabel(announcement.status) }}
                      </Badge>
                    </div>
                    <h3 class="font-semibold text-lg mb-1">{{ announcement.title }}</h3>
                    <p class="text-sm text-muted-foreground line-clamp-2">{{ announcement.content }}</p>
                    <div class="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      <span v-if="announcement.filter_type !== 'all'">
                        筛选: {{ getFilterLabel(announcement) }}
                      </span>
                      <span v-if="announcement.published_at">
                        发布于: {{ formatDate(announcement.published_at) }}
                      </span>
                      <span v-if="announcement.expires_at">
                        过期于: {{ formatDate(announcement.expires_at) }}
                      </span>
                    </div>
                  </div>
                  <div class="flex items-center gap-1">
                    <Button variant="ghost" size="icon" class="h-8 w-8" @click="openEditDialog(announcement)">
                      <Edit class="h-4 w-4" />
                    </Button>
                    <Button
                      v-if="announcement.status === 'draft'"
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8 text-green-600 hover:text-green-700"
                      :disabled="publishingId === announcement.id"
                      @click="publishAnnouncement(announcement.id)"
                    >
                      <Loader2 v-if="publishingId === announcement.id" class="h-4 w-4 animate-spin" />
                      <Send v-else class="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-8 w-8 text-destructive"
                      @click="deleteAnnouncement(announcement.id)"
                    >
                      <Trash2 class="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 创建/编辑公告对话框 -->
    <Dialog :open="showFormDialog" @update:open="(v) => { if (!v) closeFormDialog() }">
      <DialogContent class="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{{ editingAnnouncement ? '编辑公告' : '创建公告' }}</DialogTitle>
          <DialogDescription>
            {{ editingAnnouncement ? '修改公告内容' : '为该软件创建一条新公告' }}
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <!-- 公告类型 -->
          <div class="space-y-2">
            <Label>公告类型</Label>
            <Select v-model="form.announcement_type">
              <SelectTrigger>
                <SelectValue placeholder="选择公告类型" />
              </SelectTrigger>
              <SelectContent class="z-[200]">
                <SelectItem value="urgent">紧急公告</SelectItem>
                <SelectItem value="update">更新公告</SelectItem>
                <SelectItem value="operation">运营公告</SelectItem>
                <SelectItem value="custom">自定义公告</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <!-- 标题 -->
          <div class="space-y-2">
            <Label>标题</Label>
            <Input v-model="form.title" placeholder="请输入公告标题" />
          </div>

          <!-- 内容 -->
          <div class="space-y-2">
            <Label>内容</Label>
            <Textarea v-model="form.content" rows="5" placeholder="请输入公告内容" />
          </div>

          <!-- 筛选类型 -->
          <div class="space-y-2">
            <Label>目标用户筛选</Label>
            <Select v-model="form.filter_type">
              <SelectTrigger>
                <SelectValue placeholder="选择筛选方式" />
              </SelectTrigger>
              <SelectContent class="z-[200]">
                <SelectItem value="all">所有用户</SelectItem>
                <SelectItem value="version">按版本筛选</SelectItem>
                <SelectItem value="channel">按渠道筛选</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <!-- 版本筛选 -->
          <div v-if="form.filter_type === 'version'" class="space-y-2">
            <Label>目标版本</Label>
            <Input v-model="versionInput" placeholder="输入版本号后按回车添加" @keydown.enter="addVersion" />
            <div class="flex flex-wrap gap-1 mt-2">
              <Badge
                v-for="version in form.filter_versions"
                :key="version"
                variant="secondary"
                class="cursor-pointer"
                @click="removeVersion(version)"
              >
                {{ version }} <X class="h-3 w-3 ml-1" />
              </Badge>
            </div>
          </div>

          <!-- 渠道筛选 -->
          <div v-if="form.filter_type === 'channel'" class="space-y-2">
            <Label>目标渠道</Label>
            <div v-if="loadingChannels" class="text-sm text-muted-foreground">
              加载渠道中...
            </div>
            <div v-else-if="channels.length === 0" class="text-sm text-muted-foreground">
              该软件暂无渠道
            </div>
            <div v-else class="flex flex-wrap gap-2">
              <Badge
                v-for="channel in channels"
                :key="channel.id"
                :variant="form.filter_channels.includes(channel.channel_type) ? 'default' : 'outline'"
                class="cursor-pointer"
                @click="toggleChannel(channel.channel_type)"
              >
                {{ channel.name }}
              </Badge>
            </div>
          </div>

          <!-- 筛选提示 -->
          <p v-if="form.filter_type !== 'all'" class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            注意：服务端当前尚未按版本/渠道筛选投递，公告会推送给该软件的全部用户。
          </p>

          <!-- 过期时间 -->
          <div class="space-y-2">
            <Label>过期时间（可选）</Label>
            <Input v-model="form.expires_at" type="datetime-local" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeFormDialog">取消</Button>
          <Button :disabled="submitting" @click="saveAnnouncement">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ editingAnnouncement ? '保存' : '创建' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { softwareApi, type Software, type Channel } from '@/api/distribute'
import { announcementApi, type Announcement } from '@/api/announcement'
import { Package, Plus, Edit, Trash2, Send, Loader2, Megaphone, X } from 'lucide-vue-next'

const softwares = ref<Software[]>([])
const selectedSoftwareId = ref<string | null>(null)
const selectedSoftware = ref<Software | null>(null)
const announcements = ref<Announcement[]>([])
const channels = ref<Channel[]>([])
const loadingSoftwares = ref(false)
const loadingAnnouncements = ref(false)
const loadingChannels = ref(false)
const showFormDialog = ref(false)
const editingAnnouncement = ref<Announcement | null>(null)
const submitting = ref(false)
const publishingId = ref<string | null>(null)
const versionInput = ref('')
let announcementsSeq = 0
let channelsSeq = 0

const form = reactive({
  announcement_type: 'update' as 'urgent' | 'update' | 'operation' | 'custom',
  title: '',
  content: '',
  filter_type: 'all' as 'all' | 'version' | 'channel',
  filter_versions: [] as string[],
  filter_channels: [] as string[],
  expires_at: '',
})

async function loadSoftwares() {
  loadingSoftwares.value = true
  try {
    const res = await softwareApi.list()
    softwares.value = res.data
  } finally {
    loadingSoftwares.value = false
  }
}

async function selectSoftware(id: string) {
  selectedSoftwareId.value = id
  selectedSoftware.value = softwares.value.find(s => s.id === id) || null
  await loadAnnouncements()
  await loadChannels()
}

async function loadAnnouncements() {
  if (!selectedSoftwareId.value) return
  // 请求序号：切换软件时只接受最后一次请求的响应
  const seq = ++announcementsSeq
  loadingAnnouncements.value = true
  try {
    const res = await announcementApi.list(selectedSoftwareId.value)
    if (seq !== announcementsSeq) return
    announcements.value = res.data
  } catch (e: any) {
    if (seq !== announcementsSeq) return
    announcements.value = []
    alert('加载公告失败: ' + errMsg(e, '未知错误'))
  } finally {
    if (seq === announcementsSeq) loadingAnnouncements.value = false
  }
}

async function loadChannels() {
  if (!selectedSoftwareId.value) return
  const seq = ++channelsSeq
  loadingChannels.value = true
  try {
    const res = await softwareApi.channels(selectedSoftwareId.value)
    if (seq !== channelsSeq) return
    channels.value = res.data
  } catch (e: any) {
    if (seq !== channelsSeq) return
    channels.value = []
    alert('加载渠道失败: ' + errMsg(e, '未知错误'))
  } finally {
    if (seq === channelsSeq) loadingChannels.value = false
  }
}

function openCreateDialog() {
  editingAnnouncement.value = null
  resetForm()
  showFormDialog.value = true
}

function openEditDialog(announcement: Announcement) {
  editingAnnouncement.value = announcement
  form.announcement_type = announcement.announcement_type
  form.title = announcement.title
  form.content = announcement.content
  form.filter_type = announcement.filter_type
  form.filter_versions = [...announcement.filter_versions]
  form.filter_channels = [...announcement.filter_channels]
  form.expires_at = announcement.expires_at ? announcement.expires_at.slice(0, 16) : ''
  showFormDialog.value = true
}

function closeFormDialog() {
  showFormDialog.value = false
  editingAnnouncement.value = null
  resetForm()
}

function resetForm() {
  form.announcement_type = 'update'
  form.title = ''
  form.content = ''
  form.filter_type = 'all'
  form.filter_versions = []
  form.filter_channels = []
  form.expires_at = ''
}

function addVersion() {
  const version = versionInput.value.trim()
  if (version && !form.filter_versions.includes(version)) {
    form.filter_versions.push(version)
  }
  versionInput.value = ''
}

function removeVersion(version: string) {
  const idx = form.filter_versions.indexOf(version)
  if (idx > -1) {
    form.filter_versions.splice(idx, 1)
  }
}

function toggleChannel(channelType: string) {
  const idx = form.filter_channels.indexOf(channelType)
  if (idx > -1) {
    form.filter_channels.splice(idx, 1)
  } else {
    form.filter_channels.push(channelType)
  }
}

async function saveAnnouncement() {
  if (!selectedSoftwareId.value) return
  if (!form.title.trim() || !form.content.trim()) {
    alert('请填写公告标题和内容')
    return
  }
  if (form.filter_type === 'version' && form.filter_versions.length === 0) {
    alert('请至少添加一个目标版本')
    return
  }
  submitting.value = true
  try {
    const data = {
      software: selectedSoftwareId.value,
      announcement_type: form.announcement_type,
      title: form.title,
      content: form.content,
      filter_type: form.filter_type,
      filter_versions: form.filter_versions,
      filter_channels: form.filter_channels,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    }
    if (editingAnnouncement.value) {
      await announcementApi.update(editingAnnouncement.value.id, data)
    } else {
      await announcementApi.create(data)
    }
    closeFormDialog()
    await loadAnnouncements()
  } catch (e: any) {
    alert('保存失败: ' + errMsg(e, '未知错误'))
  } finally {
    submitting.value = false
  }
}

async function publishAnnouncement(id: string) {
  if (publishingId.value) return
  if (!confirm('确定要发布此公告吗？发布后将立即推送给目标用户。')) return
  publishingId.value = id
  try {
    await announcementApi.publish(id)
    await loadAnnouncements()
  } catch (error: any) {
    console.error('发布失败:', error)
    alert('发布失败: ' + errMsg(error, '请重试'))
  } finally {
    publishingId.value = null
  }
}

async function deleteAnnouncement(id: string) {
  if (!confirm('确定要删除此公告吗？')) return
  try {
    await announcementApi.delete(id)
    await loadAnnouncements()
  } catch (error: any) {
    console.error('删除失败:', error)
    alert('删除失败: ' + errMsg(error, '未知错误'))
  }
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

function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    urgent: '紧急',
    update: '更新',
    operation: '运营',
    custom: '自定义',
  }
  return labels[type] || type
}

function getTypeBadgeVariant(type: string): 'default' | 'destructive' | 'secondary' | 'outline' {
  switch (type) {
    case 'urgent':
      return 'destructive'
    case 'update':
      return 'default'
    case 'operation':
      return 'secondary'
    default:
      return 'outline'
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: '草稿',
    published: '已发布',
    expired: '已过期',
  }
  return labels[status] || status
}

function getStatusBadgeVariant(status: string): 'default' | 'secondary' | 'outline' {
  switch (status) {
    case 'published':
      return 'default'
    case 'draft':
      return 'secondary'
    case 'expired':
      return 'outline'
    default:
      return 'secondary'
  }
}

function getFilterLabel(announcement: Announcement): string {
  if (announcement.filter_type === 'version') {
    return `版本: ${announcement.filter_versions.join(', ')}`
  } else if (announcement.filter_type === 'channel') {
    return `渠道: ${announcement.filter_channels.join(', ')}`
  }
  return ''
}

function formatDate(date: string): string {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(loadSoftwares)
</script>

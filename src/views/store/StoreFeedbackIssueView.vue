<template>
  <div class="max-w-6xl mx-auto" v-if="feedback">
    <!-- 头部面包屑 -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground mb-6">
      <span class="cursor-pointer hover:text-foreground" @click="$router.push(`/dashboard/store/feedback/${appId}`)">{{ appName }}</span>
      <ChevronRight class="h-4 w-4" />
      <span class="text-foreground">{{ feedback.title }}</span>
    </div>

    <!-- 主体：左侧边栏 + 右侧内容 -->
    <div class="flex flex-col md:flex-row gap-6">
      <!-- 左侧边栏 -->
      <div class="w-full md:w-64 space-y-6 flex-shrink-0">
        <!-- 状态 -->
        <div>
          <h4 class="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">状态</h4>
          <Select v-if="canModerate" :model-value="feedback.status" @update:model-value="updateFeedbackStatus">
            <SelectTrigger>
              <SelectValue>
                <Badge :variant="getStatusVariant(feedback.status)">{{ getStatusName(feedback.status) }}</Badge>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open"><Badge variant="secondary">待处理</Badge></SelectItem>
              <SelectItem value="confirmed"><Badge variant="default" class="bg-blue-500">已确认</Badge></SelectItem>
              <SelectItem value="in_progress"><Badge variant="default" class="bg-yellow-500">处理中</Badge></SelectItem>
              <SelectItem value="resolved"><Badge variant="default" class="bg-green-500">已解决</Badge></SelectItem>
              <SelectItem value="closed"><Badge variant="destructive">已关闭</Badge></SelectItem>
            </SelectContent>
          </Select>
          <Badge v-else :variant="getStatusVariant(feedback.status)">{{ getStatusName(feedback.status) }}</Badge>
        </div>

        <!-- 负责人 -->
        <div>
          <h4 class="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">负责人</h4>
          <div class="flex items-center gap-2 p-2 rounded-lg border bg-muted/30">
            <User class="h-4 w-4 text-muted-foreground" />
            <span class="text-sm">{{ feedback.user_nickname || feedback.user_name }}</span>
          </div>
        </div>

        <!-- 标签 -->
        <div>
          <h4 class="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">类型</h4>
          <Badge :variant="getFeedbackTypeVariant(feedback.feedback_type)">
            {{ getFeedbackTypeName(feedback.feedback_type) }}
          </Badge>
        </div>

        <!-- 操作按钮 -->
        <div class="space-y-2">
          <template v-if="canModerate">
            <Button v-if="feedback.status !== 'closed'" variant="outline" class="w-full" :disabled="!!acting" @click="changeStatus('closed')">
              <XCircle class="mr-2 h-4 w-4" />关闭反馈
            </Button>
            <Button v-else variant="outline" class="w-full" :disabled="!!acting" @click="changeStatus('open')">
              <RotateCcw class="mr-2 h-4 w-4" />重新打开
            </Button>
          </template>
          <Button v-if="canDelete" variant="destructive" class="w-full" :disabled="!!acting" @click="deleteFeedback">
            <Loader2 v-if="acting === 'delete'" class="mr-2 h-4 w-4 animate-spin" />
            <Trash2 v-else class="mr-2 h-4 w-4" />删除反馈
          </Button>
        </div>
      </div>

      <!-- 右侧主内容区 -->
      <div class="flex-1 space-y-6">
        <!-- 标题 -->
        <div>
          <div class="flex items-center gap-2 mb-2">
            <Badge :variant="getStatusVariant(feedback.status)">{{ getStatusName(feedback.status) }}</Badge>
            <span class="text-muted-foreground text-sm">#{{ String(feedback.id).slice(0, 8) }}</span>
          </div>
          <h2 class="text-xl font-bold">{{ feedback.title }}</h2>
        </div>

        <!-- 原始反馈（GitHub Issue 风格） -->
        <div class="border rounded-lg overflow-hidden">
          <div class="bg-muted/30 px-4 py-3 border-b flex items-center gap-2">
            <div class="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <User class="h-3 w-3 text-primary" />
            </div>
            <span class="font-medium text-sm">{{ feedback.user_nickname || feedback.user_name }}</span>
            <span class="text-muted-foreground text-sm">创建于 {{ formatDate(feedback.created_at) }}</span>
          </div>
          <div class="p-4">
            <p class="whitespace-pre-wrap">{{ feedback.content }}</p>
          </div>
        </div>

        <!-- 开发者回复区域 -->
        <div class="border rounded-lg overflow-hidden">
          <div class="bg-muted/30 px-4 py-3 border-b">
            <span class="font-medium text-sm">开发者回复</span>
          </div>
          <div class="p-4">
            <div v-if="!editingReply && feedback.developer_reply" class="space-y-3">
              <p class="whitespace-pre-wrap">{{ feedback.developer_reply }}</p>
              <p v-if="feedback.replied_at" class="text-xs text-muted-foreground">
                回复于 {{ formatDate(feedback.replied_at) }}
              </p>
              <Button v-if="canModerate" variant="outline" size="sm" @click="startEditReply">
                <Edit class="mr-2 h-3 w-3" />编辑回复
              </Button>
            </div>
            <div v-else-if="canModerate" class="space-y-3">
              <Textarea v-model="replyForm.content" placeholder="输入回复内容..." class="min-h-[120px]" />
              <div class="flex gap-2">
                <Button size="sm" :disabled="submittingReply" @click="submitReply">
                  <Loader2 v-if="submittingReply" class="mr-2 h-3 w-3 animate-spin" />
                  <Send v-else class="mr-2 h-3 w-3" />
                  {{ feedback.developer_reply ? '更新回复' : '提交回复' }}
                </Button>
                <Button v-if="feedback.developer_reply" variant="outline" size="sm" @click="cancelEditReply">取消</Button>
              </div>
            </div>
            <div v-else class="text-sm text-muted-foreground">开发者暂未回复</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 加载中 -->
  <div v-else-if="loading" class="flex justify-center py-12">
    <Loader2 class="h-8 w-8 animate-spin" />
  </div>

  <!-- 加载失败 -->
  <div v-else class="text-center py-12 text-muted-foreground">
    <p>反馈不存在或加载失败</p>
    <Button variant="outline" class="mt-4" @click="$router.back()">返回</Button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ChevronRight, Loader2, User, XCircle, RotateCcw, Trash2, Edit, Send } from 'lucide-vue-next'
import { storeApi, type StoreApp } from '@/api/store'

interface Feedback {
  id: string
  user: number
  user_name: string
  user_nickname: string
  feedback_type: string
  title: string
  content: string
  status: string
  developer_reply: string | null
  created_at: string
  updated_at: string
  replied_at: string | null
}

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const appId = computed(() => route.params.id as string)
const feedbackId = computed(() => route.params.issueId as string)
const appName = ref('')
const app = ref<StoreApp | null>(null)
const feedback = ref<Feedback | null>(null)
const loading = ref(true)
const editingReply = ref(false)
const submittingReply = ref(false)
const acting = ref<string | null>(null)
const replyForm = ref({ content: '' })

// 权限：后端 feedback_detail 中状态/回复仅应用开发者可改；删除允许反馈本人、开发者、管理员
const isDeveloper = computed(() => !!app.value && !!authStore.user && app.value.developer === authStore.user.id)
const isOwner = computed(() => !!feedback.value && !!authStore.user && feedback.value.user === authStore.user.id)
const canModerate = computed(() => isDeveloper.value)
const canDelete = computed(() => isDeveloper.value || isOwner.value || !!authStore.user?.is_staff)

// 统一错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any): string {
  const d = e?.response?.data
  if (typeof d === 'string') return d
  const picked = d?.error || d?.detail
  if (picked) return typeof picked === 'string' ? picked : JSON.stringify(picked)
  if (d && typeof d === 'object') return JSON.stringify(d)
  return e?.message || '请求失败'
}

async function loadFeedback() {
  loading.value = true
  try {
    // 直接获取单条反馈
    const res = await storeApi.getFeedback(feedbackId.value)
    feedback.value = res.data
    replyForm.value.content = res.data.developer_reply || ''
    editingReply.value = !res.data.developer_reply
    // 加载应用信息（名称 + 开发者，用于权限判断）
    try {
      const appRes = await storeApi.appDetail(appId.value)
      app.value = appRes.data
      appName.value = appRes.data.name
    } catch (e) {
      console.error('加载应用信息失败:', e)
    }
  } catch (e: any) {
    console.error('加载反馈失败:', e)
  } finally {
    loading.value = false
  }
}

function getFeedbackTypeName(type: string) {
  return { bug: '问题反馈', feature: '功能请求', other: '其他' }[type] || type
}

function getFeedbackTypeVariant(type: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  return { bug: 'destructive', feature: 'default', other: 'secondary' }[type] as any || 'secondary'
}

function getStatusName(status: string) {
  return { open: '待处理', confirmed: '已确认', in_progress: '处理中', resolved: '已解决', closed: '已关闭' }[status] || status
}

function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, any> = { open: 'secondary', confirmed: 'default', in_progress: 'default', resolved: 'default', closed: 'destructive' }
  return variants[status] || 'secondary'
}

async function updateFeedbackStatus(newStatus: string) {
  if (!feedback.value || acting.value) return
  acting.value = 'status'
  try {
    await storeApi.updateFeedback(feedback.value.id, { status: newStatus })
    feedback.value.status = newStatus
  } catch (e: any) {
    console.error('更新状态失败:', e)
    alert('更新状态失败: ' + errMsg(e))
  } finally {
    acting.value = null
  }
}

async function changeStatus(status: string) {
  if (!feedback.value || acting.value) return
  acting.value = 'status'
  try {
    await storeApi.updateFeedback(feedback.value.id, { status })
    feedback.value.status = status
  } catch (e: any) {
    console.error('操作失败:', e)
    alert('操作失败: ' + errMsg(e))
  } finally {
    acting.value = null
  }
}

async function deleteFeedback() {
  if (!confirm('确定要删除这条反馈吗？此操作不可恢复。')) return
  if (acting.value) return
  acting.value = 'delete'
  try {
    await storeApi.deleteFeedback(feedbackId.value)
    router.push(`/dashboard/store/feedback/${appId.value}`)
  } catch (e: any) {
    console.error('删除失败:', e)
    alert('删除失败: ' + errMsg(e))
  } finally {
    acting.value = null
  }
}

function startEditReply() {
  editingReply.value = true
  replyForm.value.content = feedback.value?.developer_reply || ''
}

function cancelEditReply() {
  editingReply.value = false
  replyForm.value.content = feedback.value?.developer_reply || ''
}

async function submitReply() {
  if (!feedback.value || !replyForm.value.content.trim()) return
  submittingReply.value = true
  try {
    await storeApi.updateFeedback(feedback.value.id, { developer_reply: replyForm.value.content })
    feedback.value.developer_reply = replyForm.value.content
    feedback.value.replied_at = new Date().toISOString()
    editingReply.value = false
  } catch (e: any) {
    console.error('提交回复失败:', e)
    alert('提交回复失败: ' + errMsg(e))
  } finally {
    submittingReply.value = false
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

onMounted(loadFeedback)
// 同一路由记录内切换 id/issueId 时（组件复用）重新加载
watch([appId, feedbackId], () => loadFeedback())
</script>

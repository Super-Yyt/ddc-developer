<template>
  <div class="max-w-6xl mx-auto" v-if="app">
    <!-- 头部：应用信息 -->
    <div class="flex items-center gap-4 mb-6">
      <div class="h-12 w-12 rounded-xl bg-muted/50 flex items-center justify-center overflow-hidden border">
        <img v-if="app.icon_url" :src="app.icon_url" class="w-full h-full object-contain" />
        <Package v-else class="h-6 w-6 text-muted-foreground" />
      </div>
      <div>
        <h1 class="text-xl font-bold">{{ app.name }}</h1>
        <p class="text-sm text-muted-foreground">反馈管理</p>
      </div>
      <Button variant="outline" size="sm" class="ml-auto" @click="$router.back()">
        <ArrowLeft class="mr-2 h-4 w-4" />返回
      </Button>
    </div>

    <!-- 反馈列表 -->
    <div v-if="feedbacksLoading" class="flex justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin" />
    </div>
    <div v-else-if="feedbacks.length === 0" class="text-center py-12 text-muted-foreground">
      <MessageSquare class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p>暂无反馈</p>
    </div>
    <div v-else class="space-y-4">
      <Card v-for="feedback in feedbacks" :key="feedback.id" class="cursor-pointer hover:shadow-md transition-shadow" @click="$router.push(`/dashboard/store/feedback/${appId}/issue/${feedback.id}`)">
        <CardContent class="p-4">
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-3">
              <Badge :variant="getFeedbackTypeVariant(feedback.feedback_type)">
                {{ getFeedbackTypeName(feedback.feedback_type) }}
              </Badge>
              <h3 class="font-medium">{{ feedback.title }}</h3>
            </div>
            <Badge :variant="getStatusVariant(feedback.status)">{{ getStatusName(feedback.status) }}</Badge>
          </div>
          <p class="text-sm text-muted-foreground mt-2 line-clamp-2">{{ feedback.content }}</p>
          <div class="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            <span>{{ feedback.user_nickname || feedback.user_name }}</span>
            <span>{{ formatDate(feedback.created_at) }}</span>
            <span v-if="feedback.developer_reply" class="text-green-600 flex items-center gap-1">
              <CheckCircle class="h-3 w-3" />已回复
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
  <div v-else-if="appLoading" class="flex justify-center py-12">
    <Loader2 class="h-8 w-8 animate-spin" />
  </div>
  <div v-else class="text-center py-12 text-muted-foreground">
    <p>应用不存在或加载失败</p>
    <Button variant="outline" class="mt-4" @click="$router.back()">返回</Button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Package, ArrowLeft, Loader2, MessageSquare, CheckCircle } from 'lucide-vue-next'
import { storeApi, type StoreApp } from '@/api/store'

interface Feedback {
  id: string
  user: string
  user_name: string
  user_nickname: string
  feedback_type: string
  title: string
  content: string
  status: string
  developer_reply: string | null
  created_at: string
  updated_at: string
}

const route = useRoute()
const appId = computed(() => route.params.id as string)
const app = ref<StoreApp | null>(null)
const feedbacks = ref<Feedback[]>([])
const feedbacksLoading = ref(true)
const appLoading = ref(true)

async function loadApp() {
  appLoading.value = true
  try {
    const res = await storeApi.appDetail(appId.value)
    app.value = res.data
  } catch (e: any) {
    console.error('加载应用信息失败:', e)
  } finally {
    appLoading.value = false
  }
}

async function loadFeedbacks() {
  feedbacksLoading.value = true
  try {
    const res = await storeApi.feedbacks(appId.value)
    feedbacks.value = res.data
  } catch (e: any) {
    console.error('加载反馈失败:', e)
    feedbacks.value = []
  } finally {
    feedbacksLoading.value = false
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

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

function loadAll() {
  app.value = null
  loadApp()
  loadFeedbacks()
}

onMounted(loadAll)
// 同一路由记录内切换 /dashboard/store/feedback/:id（组件被复用）时重新加载
watch(appId, loadAll)
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6" v-if="app">
    <!-- 头部信息 -->
    <div class="flex flex-col sm:flex-row gap-6">
      <div class="h-32 w-32 rounded-2xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden border">
        <img v-if="app.icon_url" :src="app.icon_url" class="w-full h-full object-contain" />
        <Package v-else class="h-16 w-16 text-muted-foreground" />
      </div>
      <div class="flex-1">
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h1 class="text-3xl font-bold">{{ app.name }}</h1>
              <!-- 徽章展示 -->
              <Badge v-if="app.badges?.includes('official')" variant="default" class="bg-blue-500">官方</Badge>
              <Badge v-if="app.badges?.includes('verified')" variant="default" class="bg-green-500">认证</Badge>
              <Badge v-if="app.badges?.includes('featured')" variant="default" class="bg-purple-500">精选</Badge>
              <Badge v-if="app.badges?.includes('trending')" variant="default" class="bg-orange-500">热门</Badge>
              <Badge v-if="app.badges?.includes('new')" variant="default" class="bg-cyan-500">新品</Badge>
            </div>
            <p class="text-muted-foreground mt-1">{{ app.subtitle || '' }}</p>
          </div>
          <Badge :variant="app.is_free ? 'secondary' : 'default'">{{ app.is_free ? '免费' : `¥${app.price}` }}</Badge>
        </div>
        <div class="flex items-center gap-4 mt-3">
          <span class="text-sm text-muted-foreground">{{ app.developer_name }}</span>
          <div class="flex items-center gap-1">
            <Star v-for="i in 5" :key="i" class="h-4 w-4" :class="i <= Math.round(app.rating_average) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'" />
            <span class="text-sm font-medium ml-1">{{ app.rating_average }}</span>
            <span class="text-xs text-muted-foreground">({{ app.rating_count }} 评分)</span>
          </div>
        </div>
        <div class="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
          <span v-if="app.current_version">版本 {{ app.current_version }}</span>
          <span>{{ formatNumber(app.download_count) }} 次下载</span>
          <span>{{ app.view_count }} 次浏览</span>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">
          <Badge v-for="p in app.platforms" :key="p" variant="outline">{{ p }}</Badge>
          <Badge v-if="app.category_name" variant="outline">{{ app.category_name }}</Badge>
        </div>
        <div class="flex flex-wrap gap-3 mt-4">
          <Button v-if="app.download_url" :disabled="downloadingId !== null" @click="handleDownload()">
            <Loader2 v-if="downloadingId === 'main'" class="mr-2 h-4 w-4 animate-spin" />
            <Download v-else class="mr-2 h-4 w-4" />主下载<span v-if="app.current_version"> · v{{ app.current_version }}</span><span v-if="app.file_size"> · {{ formatSize(app.file_size) }}</span>
          </Button>
          <Button v-for="download in app.downloads?.filter(item => item.id) || []" :key="`${download.version_id}-${download.id}`" variant="outline" :disabled="downloadingId !== null" @click="handleDownload(download)">
            <Loader2 v-if="downloadingId === download.id" class="mr-2 h-4 w-4 animate-spin" />
            <Download v-else class="mr-2 h-4 w-4" />{{ formatDownloadName(download) }} · {{ formatSize(download.file_size) }}
          </Button>
          <Button v-if="app.website_url" variant="outline" @click="openExternal(app.website_url)">
            <ExternalLink class="mr-2 h-4 w-4" />官网
          </Button>
          <Button v-if="app.source_url" variant="outline" @click="openExternal(app.source_url)">
            <Github class="mr-2 h-4 w-4" />源码
          </Button>
        </div>
      </div>
    </div>

    <!-- 截图 -->
    <div v-if="app.screenshots && app.screenshots.length > 0">
      <h2 class="text-lg font-semibold mb-3">截图</h2>
      <div class="flex gap-3 overflow-x-auto pb-2">
        <img v-for="s in app.screenshots" :key="s.id" :src="s.image_url" class="h-48 rounded-lg border object-cover flex-shrink-0" />
      </div>
    </div>

    <!-- 描述 -->
    <Card>
      <CardHeader><CardTitle>应用描述</CardTitle></CardHeader>
      <CardContent>
        <p class="text-sm whitespace-pre-wrap">{{ app.description || '暂无描述' }}</p>
      </CardContent>
    </Card>

    <!-- 评分和评论 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <CardTitle>用户评价</CardTitle>
          <Button v-if="authStore.isAuthenticated && !app.user_review" size="sm" @click="showReviewDialog = true">
            <Star class="mr-2 h-4 w-4" />写评价
          </Button>
          <Button v-else-if="!authStore.isAuthenticated" size="sm" variant="outline" @click="router.push('/login')">
            登录后写评价
          </Button>
        </div>
      </CardHeader>
      <CardContent class="space-y-6">
        <!-- 评分概览 -->
        <div class="flex items-center gap-6">
          <div class="text-center">
            <div class="text-4xl font-bold">{{ app.rating_average }}</div>
            <div class="flex mt-1">
              <Star v-for="i in 5" :key="i" class="h-4 w-4" :class="i <= Math.round(app.rating_average) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'" />
            </div>
            <p class="text-xs text-muted-foreground mt-1">{{ app.rating_count }} 条评价</p>
          </div>
          <div class="flex-1 space-y-1">
            <div v-for="star in [5,4,3,2,1]" :key="star" class="flex items-center gap-2">
              <span class="text-xs w-3">{{ star }}</span>
              <Star class="h-3 w-3 text-yellow-500 fill-yellow-500" />
              <div class="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div class="h-full bg-yellow-500 rounded-full" :style="{ width: getRatingPercent(star) + '%' }" />
              </div>
              <span class="text-xs text-muted-foreground w-6 text-right">{{ getRatingCount(star) }}</span>
            </div>
          </div>
        </div>

        <!-- 我的评价 -->
        <div v-if="app.user_review" class="p-4 rounded-lg border bg-muted/30">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-medium">我的评价</span>
            <Button variant="ghost" size="sm" @click="showReviewDialog = true">编辑</Button>
          </div>
          <div class="flex items-center gap-1 mb-1">
            <Star v-for="i in 5" :key="i" class="h-4 w-4" :class="i <= app.user_review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'" />
          </div>
          <p v-if="app.user_review.title" class="font-medium text-sm">{{ app.user_review.title }}</p>
          <p v-if="app.user_review.content" class="text-sm text-muted-foreground">{{ app.user_review.content }}</p>
        </div>

        <!-- 评论列表 -->
        <div v-if="reviewsLoading" class="flex justify-center py-4"><Loader2 class="h-6 w-6 animate-spin" /></div>
        <div v-else-if="reviews.length === 0" class="text-center py-4 text-muted-foreground text-sm">暂无评价</div>
        <div v-else class="space-y-4">
          <div v-for="review in reviews" :key="review.id" class="border-b pb-4 last:border-b-0">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div class="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <User class="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p class="text-sm font-medium">{{ review.user_nickname || review.user_name }}</p>
                  <p class="text-xs text-muted-foreground">{{ formatDate(review.created_at) }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <div class="flex">
                  <Star v-for="i in 5" :key="i" class="h-3 w-3" :class="i <= review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'" />
                </div>
                <!-- 删除按钮：评论作者或应用开发者可以删除 -->
                <Button 
                  v-if="canDeleteReview(review)" 
                  variant="ghost" 
                  size="sm" 
                  class="h-6 w-6 p-0 text-destructive"
                  @click="deleteReview(review)"
                >
                  <Trash2 class="h-3 w-3" />
                </Button>
              </div>
            </div>
            <p v-if="review.title" class="font-medium text-sm mt-2">{{ review.title }}</p>
            <p v-if="review.content" class="text-sm text-muted-foreground mt-1">{{ review.content }}</p>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 问题反馈 -->
    <Card>
      <CardHeader>
        <div class="flex items-center justify-between">
          <CardTitle>问题反馈</CardTitle>
          <Button v-if="authStore.isAuthenticated" size="sm" @click="showFeedbackDialog = true">
            <MessageSquarePlus class="mr-2 h-4 w-4" />提交反馈
          </Button>
          <Button v-else size="sm" variant="outline" @click="router.push('/login')">
            登录后提交反馈
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="feedbacksLoading" class="flex justify-center py-4"><Loader2 class="h-6 w-6 animate-spin" /></div>
        <div v-else-if="feedbacks.length === 0" class="text-center py-4 text-muted-foreground text-sm">暂无反馈</div>
        <div v-else class="space-y-4">
          <div v-for="fb in feedbacks" :key="fb.id" class="border-b pb-4 last:border-b-0">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <Badge :variant="fb.feedback_type === 'bug' ? 'destructive' : fb.feedback_type === 'feature' ? 'default' : 'secondary'" class="text-xs">
                  {{ fb.feedback_type === 'bug' ? '问题' : fb.feedback_type === 'feature' ? '功能请求' : '其他' }}
                </Badge>
                <span class="font-medium text-sm">{{ fb.title }}</span>
              </div>
              <Badge variant="outline" class="text-xs">{{ getFeedbackStatusName(fb.status) }}</Badge>
            </div>
            <p class="text-sm text-muted-foreground mt-1">{{ fb.content }}</p>
            <p class="text-xs text-muted-foreground mt-1">{{ fb.user_nickname || fb.user_name }} · {{ formatDate(fb.created_at) }}</p>
            <div v-if="fb.developer_reply" class="mt-2 p-3 rounded-lg bg-muted/50 border">
              <p class="text-xs font-medium text-primary mb-1">开发者回复</p>
              <p class="text-sm">{{ fb.developer_reply }}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <!-- 开发者联系方式 -->
    <Card v-if="app.developer_email || app.developer_qq || app.developer_wechat || app.developer_contact_custom || app.support_url || app.developer_website">
      <CardHeader><CardTitle>开发者联系方式</CardTitle></CardHeader>
      <CardContent>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div v-if="app.developer_email" class="flex items-center gap-2"><Mail class="h-4 w-4 text-muted-foreground" /><span>{{ app.developer_email }}</span></div>
          <div v-if="app.developer_qq" class="flex items-center gap-2"><MessageCircle class="h-4 w-4 text-muted-foreground" /><span>QQ: {{ app.developer_qq }}</span></div>
          <div v-if="app.developer_wechat" class="flex items-center gap-2"><MessageCircle class="h-4 w-4 text-muted-foreground" /><span>微信: {{ app.developer_wechat }}</span></div>
          <div v-if="app.developer_contact_custom" class="flex items-center gap-2"><MessageCircle class="h-4 w-4 text-muted-foreground" /><span>{{ app.developer_contact_custom }}</span></div>
          <div v-if="app.support_url" class="flex items-center gap-2"><ExternalLink class="h-4 w-4 text-muted-foreground" /><a :href="app.support_url" target="_blank" class="text-primary hover:underline">支持页面</a></div>
          <div v-if="app.developer_website" class="flex items-center gap-2"><ExternalLink class="h-4 w-4 text-muted-foreground" /><a :href="app.developer_website" target="_blank" class="text-primary hover:underline">开发者网站</a></div>
        </div>
      </CardContent>
    </Card>

    <!-- 写评价对话框 -->
    <Dialog :open="showReviewDialog" @update:open="(v) => showReviewDialog = v">
      <DialogContent class="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>{{ app.user_review ? '编辑评价' : '写评价' }}</DialogTitle>
          <DialogDescription>分享你对 {{ app.name }} 的使用体验</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>评分</Label>
            <div class="flex gap-1">
              <Star v-for="i in 5" :key="i" class="h-8 w-8 cursor-pointer transition-colors"
                :class="i <= reviewForm.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 hover:text-yellow-400'"
                @click="reviewForm.rating = i" />
            </div>
          </div>
          <div class="space-y-2">
            <Label>标题</Label>
            <Input v-model="reviewForm.title" placeholder="一句话总结" />
          </div>
          <div class="space-y-2">
            <Label>详细评价</Label>
            <textarea v-model="reviewForm.content" class="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="分享你的使用体验..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showReviewDialog = false">取消</Button>
          <Button :disabled="reviewForm.rating === 0 || submittingReview" @click="submitReview">
            <Loader2 v-if="submittingReview" class="mr-2 h-4 w-4 animate-spin" />提交
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 提交反馈对话框 -->
    <Dialog :open="showFeedbackDialog" @update:open="(v) => showFeedbackDialog = v">
      <DialogContent class="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>提交反馈</DialogTitle>
          <DialogDescription>报告问题或提出功能请求</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>反馈类型</Label>
            <div class="flex gap-2">
              <Badge v-for="t in [{v:'bug',l:'问题反馈'},{v:'feature',l:'功能请求'},{v:'other',l:'其他'}]" :key="t.v"
                :variant="feedbackForm.feedback_type === t.v ? 'default' : 'outline'"
                class="cursor-pointer" @click="feedbackForm.feedback_type = t.v">{{ t.l }}</Badge>
            </div>
          </div>
          <div class="space-y-2">
            <Label>标题 *</Label>
            <Input v-model="feedbackForm.title" placeholder="简要描述问题或请求" />
          </div>
          <div class="space-y-2">
            <Label>详细描述 *</Label>
            <textarea v-model="feedbackForm.content" class="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="请详细描述你遇到的问题或想要的功能..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showFeedbackDialog = false">取消</Button>
          <Button :disabled="!feedbackForm.title || !feedbackForm.content || submittingFeedback" @click="submitFeedback">
            <Loader2 v-if="submittingFeedback" class="mr-2 h-4 w-4 animate-spin" />提交反馈
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
  <div v-else-if="appLoading" class="flex justify-center py-12"><Loader2 class="h-8 w-8 animate-spin" /></div>
  <div v-else class="text-center py-12 text-muted-foreground">应用不存在或加载失败</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Star, Package, Download, ExternalLink, Github, User, Loader2, MessageSquarePlus, Mail, MessageCircle, Trash2 } from 'lucide-vue-next'
import { storeApi, type StoreApp, type StoreReview, type StoreDownload } from '@/api/store'

const route = useRoute()
const appId = computed(() => route.params.id as string)
const router = useRouter()
const authStore = useAuthStore()

const app = ref<StoreApp | null>(null)
const appLoading = ref(true)
const downloadingId = ref<string | null>(null)
const currentUser = computed(() => authStore.user)
const reviews = ref<StoreReview[]>([])
const reviewsLoading = ref(false)
const showReviewDialog = ref(false)
const submittingReview = ref(false)
const reviewForm = ref({ rating: 0, title: '', content: '' })
const showFeedbackDialog = ref(false)
const submittingFeedback = ref(false)
const feedbackForm = ref({ feedback_type: 'bug', title: '', content: '' })
const feedbacks = ref<any[]>([])
const feedbacksLoading = ref(false)

async function loadApp() {
  appLoading.value = true
  try {
    const res = await storeApi.appDetail(appId.value)
    app.value = res.data
    if (app.value?.user_review) {
      reviewForm.value = {
        rating: app.value.user_review.rating,
        title: app.value.user_review.title,
        content: app.value.user_review.content,
      }
    }
  } catch (e: any) {
    console.error('加载应用详情失败:', e)
  } finally {
    appLoading.value = false
  }
}

async function loadReviews() {
  reviewsLoading.value = true
  try {
    const res = await storeApi.reviews(appId.value)
    reviews.value = res.data
  } catch (e: any) {
    console.error('加载评论失败:', e)
    reviews.value = []
  } finally {
    reviewsLoading.value = false
  }
}

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

// 统一错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any): string {
  const d = e?.response?.data
  if (typeof d === 'string') return d
  const picked = d?.error || d?.detail
  if (picked) return typeof picked === 'string' ? picked : JSON.stringify(picked)
  if (d && typeof d === 'object') return JSON.stringify(d)
  return e?.message || '请求失败'
}

async function handleDownload(download?: StoreDownload) {
  if (!app.value || downloadingId.value) return
  downloadingId.value = download?.id ?? 'main'
  // 在用户手势调用栈内先占位打开窗口，避免 await 之后 window.open 被浏览器弹窗拦截
  const w = window.open('', '_blank')
  try {
    const response = await storeApi.downloadApp(appId.value, download)
    if (w) {
      w.opener = null
      w.location.href = response.data.download_url
    } else {
      alert('请允许弹出窗口以下载')
    }
    app.value.download_count = response.data.download_count
  } catch (error: any) {
    if (w) w.close()
    alert(errMsg(error))
  } finally {
    downloadingId.value = null
  }
}

async function submitReview() {
  if (reviewForm.value.rating === 0) return
  submittingReview.value = true
  try {
    if (app.value?.user_review) {
      await storeApi.updateReview(appId.value, app.value.user_review.id, reviewForm.value)
    } else {
      await storeApi.createReview(appId.value, reviewForm.value)
    }
    showReviewDialog.value = false
    await loadApp()
    await loadReviews()
  } catch (e: any) {
    alert('提交失败: ' + (e.response?.data?.detail || e.response?.data?.non_field_errors?.[0] || e.message))
  } finally {
    submittingReview.value = false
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

async function submitFeedback() {
  if (!feedbackForm.value.title || !feedbackForm.value.content) return
  submittingFeedback.value = true
  try {
    await storeApi.createFeedback({
      app: appId.value,
      feedback_type: feedbackForm.value.feedback_type,
      title: feedbackForm.value.title,
      content: feedbackForm.value.content,
    })
    showFeedbackDialog.value = false
    feedbackForm.value = { feedback_type: 'bug', title: '', content: '' }
    await loadFeedbacks()
  } catch (e: any) {
    alert('提交失败: ' + (e.response?.data?.error || e.message))
  } finally {
    submittingFeedback.value = false
  }
}

function getFeedbackStatusName(s: string) {
  return { open: '待处理', confirmed: '已确认', in_progress: '处理中', resolved: '已解决', closed: '已关闭' }[s] || s
}

// 判断当前用户是否可以删除评论
function canDeleteReview(review: StoreReview): boolean {
  if (!currentUser.value) return false
  // 评论作者可以删除
  if (review.user === currentUser.value.id) return true
  // 应用开发者可以删除
  if (app.value?.developer === currentUser.value.id) return true
  return false
}

// 删除评论
async function deleteReview(review: StoreReview) {
  if (!confirm('确定要删除这条评论吗？')) return
  try {
    await storeApi.deleteReview(appId.value, review.id)
    await loadReviews()
    await loadApp()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.detail || e.message))
  }
}

const ratingDistribution = computed(() => {
  const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  reviews.value.forEach(r => { dist[r.rating] = (dist[r.rating] || 0) + 1 })
  return dist
})

function getRatingPercent(star: number) {
  const total = reviews.value.length || 1
  return Math.round(((ratingDistribution.value[star] || 0) / total) * 100)
}

function getRatingCount(star: number) {
  return ratingDistribution.value[star] || 0
}

function formatNumber(num: number) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

function formatDownloadName(download: StoreDownload) {
  const target = [download.os, download.arch].filter(Boolean).join(' ')
  return [download.channel, `v${download.version}`, target].filter(Boolean).join(' · ')
}

function formatSize(bytes: number) {
  if (!bytes) return '未知大小'
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

function loadAll() {
  app.value = null
  loadApp()
  loadReviews()
  loadFeedbacks()
}

onMounted(loadAll)
// 同一路由记录内切换 /store/:id（组件被复用）时重新加载
watch(appId, loadAll)
</script>

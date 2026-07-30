<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">我的游戏</h1>
        <p class="text-muted-foreground mt-1">管理你在 OS Games 上提交的游戏</p>
      </div>
      <Button @click="router.push({ name: 'osgames-game-create' })">
        <Plus class="mr-2 h-4 w-4" />创建游戏
      </Button>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardContent class="p-4 flex items-center gap-4">
          <div class="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Gamepad2 class="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p class="text-sm text-muted-foreground">游戏总数</p>
            <p class="text-2xl font-bold">{{ totalCount }}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4 flex items-center gap-4">
          <div class="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
            <Package class="h-5 w-5 text-green-500" />
          </div>
          <div>
            <p class="text-sm text-muted-foreground">已上架</p>
            <p class="text-2xl font-bold">{{ publishedCount }}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4 flex items-center gap-4">
          <div class="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
            <Loader2 class="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <p class="text-sm text-muted-foreground">待审核</p>
            <p class="text-2xl font-bold">{{ pendingCount }}</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 状态筛选 -->
    <div class="flex gap-2">
      <Button v-for="filter in filters" :key="filter.value"
        :variant="currentFilter === filter.value ? 'default' : 'outline'" size="sm"
        @click="switchFilter(filter.value)">
        {{ filter.label }}
      </Button>
    </div>

    <!-- 游戏列表 -->
    <div v-if="loading" class="flex justify-center py-12"><Loader2 class="h-8 w-8 animate-spin" /></div>
    <div v-else-if="filteredGames.length === 0" class="text-center py-12 text-muted-foreground">
      <Gamepad2 class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p>你还没有{{ currentFilter === 'all' ? '' : getStatusName(currentFilter) }}的游戏</p>
      <Button class="mt-4" @click="router.push({ name: 'osgames-game-create' })">
        <Plus class="mr-2 h-4 w-4" />创建第一个游戏
      </Button>
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card v-for="game in filteredGames" :key="game.id" class="hover:shadow-md transition-shadow">
        <CardContent class="p-4">
          <div class="flex gap-4">
            <div class="h-14 w-14 rounded-xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img v-if="game.icon_url" :src="game.icon_url" class="w-full h-full object-contain" />
              <Gamepad2 v-else class="h-7 w-7 text-muted-foreground" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold truncate">{{ game.name }}</h3>
                <Badge :variant="getStatusVariant(game.status)">{{ getStatusName(game.status) }}</Badge>
              </div>
              <p class="text-sm text-muted-foreground truncate">{{ game.short_description }}</p>
              <!-- 平台标签 -->
              <div class="flex gap-1 mt-1 flex-wrap">
                <Badge v-for="p in game.platforms" :key="p" variant="outline" class="text-[10px] px-1 py-0">{{ p }}</Badge>
              </div>
              <!-- 价格类型 -->
              <p class="text-xs text-muted-foreground mt-1">{{ getPriceTypeName(game.price_type) }}</p>
              <p v-if="game.rejection_reason" class="text-xs text-destructive mt-1 bg-destructive/10 px-2 py-1 rounded">
                拒绝理由：{{ game.rejection_reason }}
              </p>
            </div>
          </div>
          <div class="flex gap-2 mt-3 pt-3 border-t">
            <Button variant="outline" size="sm" class="flex-1" @click="editGame(game)">
              <Edit class="mr-1 h-3 w-3" />编辑
            </Button>
            <Button v-if="game.status === 'draft' || game.status === 'rejected'" size="sm" class="flex-1" @click="submitGame(game)" :disabled="submittingId === game.id">
              <Loader2 v-if="submittingId === game.id" class="mr-1 h-3 w-3 animate-spin" />
              <Send v-else class="mr-1 h-3 w-3" />提交审核
            </Button>
            <Button v-if="game.status === 'published'" variant="outline" size="sm" @click="viewIssues(game)">
              <MessageSquare class="mr-1 h-3 w-3" />反馈
            </Button>
            <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteGame(game)">
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 删除确认对话框 -->
    <Dialog :open="showDeleteDialog" @update:open="(v) => { if (!v) showDeleteDialog = false }">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>确认删除</DialogTitle>
          <DialogDescription>确定要删除游戏 "{{ deletingGame?.name }}" 吗？此操作不可恢复。</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false">取消</Button>
          <Button variant="destructive" :disabled="deleting" @click="confirmDelete">
            <Loader2 v-if="deleting" class="mr-2 h-4 w-4 animate-spin" />
            删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 反馈管理对话框 -->
    <Dialog :open="showIssuesDialog" @update:open="(v) => { if (!v) showIssuesDialog = false }">
      <DialogContent class="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{{ issuesGame?.name }} - 问题反馈</DialogTitle>
          <DialogDescription>查看和管理用户提交的问题反馈</DialogDescription>
        </DialogHeader>
        <div v-if="issuesLoading" class="flex justify-center py-8">
          <Loader2 class="h-6 w-6 animate-spin" />
        </div>
        <div v-else-if="issues.length === 0" class="text-center py-8 text-muted-foreground">
          <MessageSquare class="h-10 w-10 mx-auto mb-3 opacity-50" />
          <p>暂无反馈</p>
        </div>
        <div v-else class="space-y-3">
          <div v-for="issue in issues" :key="issue.id" class="p-3 rounded-lg border">
            <div class="flex items-center justify-between mb-1">
              <div class="flex items-center gap-2">
                <span class="font-medium text-sm">{{ issue.title }}</span>
                <Badge variant="outline" class="text-[10px]">{{ getIssueTypeLabel(issue.issue_type) }}</Badge>
              </div>
              <div class="flex items-center gap-2">
                <Badge :variant="getIssueStatusVariant(issue.status)">{{ getIssueStatusLabel(issue.status) }}</Badge>
                <Button variant="ghost" size="icon" class="h-6 w-6" @click="deleteIssueById(issue.id)">
                  <Trash2 class="h-3 w-3 text-destructive" />
                </Button>
              </div>
            </div>
            <p class="text-sm text-muted-foreground">{{ issue.content }}</p>
            <div class="flex items-center justify-between mt-2">
              <span class="text-xs text-muted-foreground">{{ issue.username }} · {{ new Date(issue.created_at).toLocaleDateString() }}</span>
              <select
                :value="issue.status"
                @change="updateIssueStatus(issue.id, ($event.target as HTMLSelectElement).value)"
                class="text-xs border rounded px-2 py-1 bg-background"
              >
                <option value="open">待处理</option>
                <option value="confirmed">已确认</option>
                <option value="in_progress">处理中</option>
                <option value="resolved">已解决</option>
                <option value="closed">已关闭</option>
              </select>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Gamepad2, Plus, Edit, Trash2, Send, Loader2, Package, MessageSquare, ExternalLink, Copy, Link } from 'lucide-vue-next'
import { osgamesApi, type OSGamesGame } from '@/api/osgames'

const router = useRouter()
const loading = ref(false)
const games = ref<OSGamesGame[]>([])
const currentFilter = ref('all')
const showDeleteDialog = ref(false)
const deletingGame = ref<OSGamesGame | null>(null)
const deleting = ref(false)
const submittingId = ref<string | null>(null)

// 反馈管理
const showIssuesDialog = ref(false)
const issuesGame = ref<OSGamesGame | null>(null)
const issues = ref<any[]>([])
const issuesLoading = ref(false)

const filters = [
  { label: '全部', value: 'all' },
  { label: '草稿', value: 'draft' },
  { label: '待审核', value: 'pending' },
  { label: '已上架', value: 'published' },
  { label: '已拒绝', value: 'rejected' },
]

const filteredGames = computed(() => {
  if (currentFilter.value === 'all') return games.value
  return games.value.filter(g => g.status === currentFilter.value)
})

const totalCount = computed(() => games.value.length)
const publishedCount = computed(() => games.value.filter(g => g.status === 'published').length)
const pendingCount = computed(() => games.value.filter(g => g.status === 'pending').length)

function switchFilter(value: string) {
  currentFilter.value = value
}

function editGame(game: OSGamesGame) {
  router.push({ name: 'osgames-game-edit', params: { id: game.id } })
}

async function submitGame(game: OSGamesGame) {
  submittingId.value = game.id
  try {
    await osgamesApi.submit(game.id)
    await loadGames()
  } catch (e: any) {
    alert('提交失败: ' + (e.response?.data?.error || e.message))
  } finally {
    submittingId.value = null
  }
}

function deleteGame(game: OSGamesGame) {
  deletingGame.value = game
  showDeleteDialog.value = true
}

async function confirmDelete() {
  if (!deletingGame.value) return
  deleting.value = true
  try {
    await osgamesApi.delete(deletingGame.value.id)
    showDeleteDialog.value = false
    deletingGame.value = null
    await loadGames()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.error || e.message))
  } finally {
    deleting.value = false
  }
}

function getStatusName(status: string) {
  const names: Record<string, string> = { draft: '草稿', pending: '审核中', published: '已上架', rejected: '已拒绝', removed: '已下架' }
  return names[status] || status
}

function getStatusVariant(s: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { draft: 'secondary', pending: 'outline', published: 'default', rejected: 'destructive', removed: 'destructive' }
  return variants[s] || 'secondary'
}

function getPriceTypeName(type: string) {
  return { free: '免费', paid: '付费', donation: '捐赠支持' }[type] || type
}

function copyLink(url: string) {
  navigator.clipboard.writeText(url).then(() => {
    alert('链接已复制: ' + url)
  }).catch(() => {
    // 降级方案
    const textarea = document.createElement('textarea')
    textarea.value = url
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    alert('链接已复制: ' + url)
  })
}

function getIssueTypeLabel(type: string) {
  return { bug: '程序缺陷', feature: '功能建议', question: '问题咨询', other: '其他' }[type] || type
}

function getIssueStatusLabel(status: string) {
  return { open: '待处理', confirmed: '已确认', in_progress: '处理中', resolved: '已解决', closed: '已关闭' }[status] || status
}

function getIssueStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { open: 'destructive', confirmed: 'outline', in_progress: 'secondary', resolved: 'default', closed: 'secondary' }
  return variants[status] || 'secondary'
}

async function viewIssues(game: OSGamesGame) {
  issuesGame.value = game
  showIssuesDialog.value = true
  issuesLoading.value = true
  try {
    const res = await osgamesApi.gameIssues(game.id)
    issues.value = res.data || []
  } catch {
    issues.value = []
  } finally {
    issuesLoading.value = false
  }
}

async function updateIssueStatus(issueId: number, status: string) {
  try {
    await osgamesApi.updateIssueStatus(issueId, { status })
    if (issuesGame.value) {
      const res = await osgamesApi.gameIssues(issuesGame.value.id)
      issues.value = res.data || []
    }
  } catch (e: any) {
    alert('更新失败: ' + (e.response?.data?.detail || e.message))
  }
}

async function deleteIssueById(issueId: number) {
  if (!confirm('确定要删除这条反馈吗？')) return
  try {
    await osgamesApi.deleteIssue(issueId)
    if (issuesGame.value) {
      const res = await osgamesApi.gameIssues(issuesGame.value.id)
      issues.value = res.data || []
    }
  } catch {
    alert('删除失败')
  }
}

async function loadGames() {
  loading.value = true
  try {
    const res = await osgamesApi.list()
    games.value = res.data || []
  } catch (e: any) {
    alert('加载失败: ' + (e.response?.data?.error || e.message))
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadGames()
})
</script>

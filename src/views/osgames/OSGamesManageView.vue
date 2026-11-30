<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">游戏管理</h1>
        <p class="text-muted-foreground mt-1">审核开发者提交的游戏上架申请，管理游戏分类</p>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" size="sm" @click="$router.push('/dashboard/osgames/categories')">
          <Tags class="mr-2 h-4 w-4" />分类管理
        </Button>
        <Badge variant="outline" class="text-sm">待审核: {{ pendingTotal }}</Badge>
      </div>
    </div>

    <!-- Tab 切换 -->
    <div class="flex gap-2">
      <Button v-for="tab in tabs" :key="tab.value"
        :variant="currentTab === tab.value ? 'default' : 'outline'" size="sm"
        @click="switchTab(tab.value)">
        {{ tab.label }}
      </Button>
    </div>

    <!-- 游戏列表 -->
    <div v-if="loading" class="flex justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin" />
    </div>
    <div v-else-if="games.length === 0" class="text-center py-12 text-muted-foreground">
      <Package class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p>暂无{{ currentTab === 'pending' ? '待审核' : currentTab === 'published' ? '已上架' : currentTab === 'rejected' ? '已拒绝' : '' }}的游戏</p>
    </div>
    <div v-else class="space-y-4">
      <Card v-for="game in games" :key="game.id" class="hover:shadow-md transition-shadow">
        <CardContent class="p-4">
          <div class="flex gap-4">
            <div class="h-16 w-16 rounded-xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img v-if="game.icon_url" :src="game.icon_url" :alt="game.name" class="w-full h-full object-contain" />
              <Package v-else class="h-7 w-7 text-muted-foreground" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold">{{ game.name }}</h3>
                <Badge :variant="getStatusVariant(game.status)">{{ getStatusName(game.status) }}</Badge>
              </div>
              <p class="text-sm text-muted-foreground">{{ game.short_description }}</p>
              <div class="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                <span>开发者: {{ game.developer_name }}</span>
                <span>提交时间: {{ formatDate(game.created_at) }}</span>
                <span v-if="game.category_name">分类: {{ game.category_name }}</span>
              </div>
              <!-- 徽章展示 -->
              <div v-if="game.badges?.length" class="flex gap-1 mt-2 flex-wrap">
                <Badge v-if="game.badges.includes('official')" variant="default" class="bg-blue-500 text-[10px] px-1 py-0">官方</Badge>
                <Badge v-if="game.badges.includes('verified')" variant="default" class="bg-green-500 text-[10px] px-1 py-0">认证</Badge>
                <Badge v-if="game.badges.includes('featured')" variant="default" class="bg-purple-500 text-[10px] px-1 py-0">精选</Badge>
                <Badge v-if="game.badges.includes('trending')" variant="default" class="bg-orange-500 text-[10px] px-1 py-0">热门</Badge>
                <Badge v-if="game.badges.includes('new')" variant="default" class="bg-cyan-500 text-[10px] px-1 py-0">新品</Badge>
              </div>
            </div>
            <div class="flex flex-col gap-2">
              <Button size="sm" @click="viewDetail(game)">
                <Shield class="mr-1 h-3 w-3" />查看详情
              </Button>
              <template v-if="game.status === 'pending'">
                <Button size="sm" variant="default" :disabled="actingId === game.id" @click="approveGame(game)">
                  <Loader2 v-if="actingId === game.id" class="mr-1 h-3 w-3 animate-spin" />
                  <Check v-else class="mr-1 h-3 w-3" />通过
                </Button>
                <Button size="sm" variant="destructive" :disabled="actingId === game.id" @click="rejectGame(game)">
                  <Loader2 v-if="actingId === game.id" class="mr-1 h-3 w-3 animate-spin" />
                  <X v-else class="mr-1 h-3 w-3" />拒绝
                </Button>
              </template>
              <template v-if="game.status === 'published'">
                <Button size="sm" variant="destructive" :disabled="actingId === game.id" @click="takedownGame(game)">
                  <Loader2 v-if="actingId === game.id" class="mr-1 h-3 w-3 animate-spin" />
                  <Ban v-else class="mr-1 h-3 w-3" />下架
                </Button>
              </template>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 详情对话框 -->
    <Dialog :open="showDetailDialog" @update:open="(v) => { if (!v) showDetailDialog = false }">
      <DialogContent class="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>游戏详情</DialogTitle>
        </DialogHeader>
        <div v-if="selectedGame" class="space-y-4 py-4">
          <div class="flex gap-4">
            <img v-if="selectedGame.icon_url" :src="selectedGame.icon_url" :alt="selectedGame.name" class="h-20 w-20 rounded-xl object-contain border" />
            <div>
              <h2 class="text-xl font-bold">{{ selectedGame.name }}</h2>
              <p class="text-muted-foreground">{{ selectedGame.subtitle }}</p>
              <div class="flex gap-2 mt-2">
                <Badge>{{ selectedGame.developer_name }}</Badge>
                <Badge variant="outline">{{ selectedGame.category_name }}</Badge>
                <Badge variant="outline">{{ getPriceTypeName(selectedGame.price_type) }}</Badge>
              </div>
            </div>
          </div>

          <div class="border-t pt-4">
            <h4 class="font-medium mb-2">简短描述</h4>
            <p class="text-sm">{{ selectedGame.short_description }}</p>
          </div>

          <div class="border-t pt-4">
            <h4 class="font-medium mb-2">详细描述</h4>
            <p class="text-sm whitespace-pre-wrap">{{ selectedGame.description || '暂无' }}</p>
          </div>

          <div class="border-t pt-4">
            <h4 class="font-medium mb-2">游戏信息</h4>
            <div class="space-y-2 text-sm">
              <p>支持平台: {{ selectedGame.platforms?.join(', ') || '未指定' }}</p>
              <p>价格类型: {{ getPriceTypeName(selectedGame.price_type) }}</p>
              <p v-if="selectedGame.price_type === 'paid'">价格: ¥{{ selectedGame.price }}</p>
              <p v-if="selectedGame.price_type === 'donation' && selectedGame.donation_url">捐赠链接: <a :href="selectedGame.donation_url" target="_blank" class="text-primary hover:underline">{{ selectedGame.donation_url }}</a></p>
              <p v-if="selectedGame.website_url">官网: <a :href="selectedGame.website_url" target="_blank" class="text-primary hover:underline">{{ selectedGame.website_url }}</a></p>
              <p v-if="selectedGame.source_url">源码: <a :href="selectedGame.source_url" target="_blank" class="text-primary hover:underline">{{ selectedGame.source_url }}</a></p>
              <p v-if="selectedGame.gitea_repo">Gitea: {{ selectedGame.gitea_repo }}</p>
              <p v-if="selectedGame.distribute_software">关联分发软件: {{ selectedGame.distribute_software }}</p>
              <p>下载次数: {{ selectedGame.download_count }}</p>
              <p>浏览次数: {{ selectedGame.view_count }}</p>
              <p v-if="selectedGame.rating_count">评分: {{ selectedGame.rating_average }} / 5 ({{ selectedGame.rating_count }} 个评价)</p>
            </div>
            <!-- 自定义链接 -->
            <div v-if="selectedGame.custom_links?.length" class="mt-3">
              <h5 class="text-sm font-medium mb-2">自定义链接</h5>
              <div class="flex flex-wrap gap-2">
                <template v-for="(link, idx) in selectedGame.custom_links" :key="idx">
                  <button
                    v-if="link.action === 'copy'"
                    class="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-muted hover:bg-muted/80 transition-colors"
                    @click="copyLink(link.url)"
                  >
                    <Copy class="h-3 w-3" /> {{ link.label }}
                  </button>
                  <a
                    v-else
                    :href="link.url"
                    target="_blank"
                    class="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-muted hover:bg-muted/80 transition-colors"
                  >
                    <ExternalLink class="h-3 w-3" /> {{ link.label }}
                  </a>
                </template>
              </div>
            </div>
          </div>

          <div v-if="selectedGame.screenshots?.length" class="border-t pt-4">
            <h4 class="font-medium mb-2">截图</h4>
            <div class="flex gap-2 overflow-x-auto">
              <img v-for="s in selectedGame.screenshots" :key="s.id" :src="s.image_url" :alt="`${selectedGame.name} 截图`" class="h-32 rounded-lg border object-cover" />
            </div>
          </div>

          <!-- 徽章设置 -->
          <div class="border-t pt-4">
            <h4 class="font-medium mb-3">游戏徽章设置</h4>
            <div class="flex flex-wrap gap-3">
              <div class="flex items-center gap-2">
                <input type="checkbox" id="badge-official"
                  :checked="selectedGame.badges?.includes('official')"
                  @change="toggleBadge('official')" class="rounded" />
                <Label for="badge-official" class="cursor-pointer flex items-center gap-1">
                  <Badge variant="default" class="bg-blue-500">官方</Badge>
                </Label>
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" id="badge-verified"
                  :checked="selectedGame.badges?.includes('verified')"
                  @change="toggleBadge('verified')" class="rounded" />
                <Label for="badge-verified" class="cursor-pointer flex items-center gap-1">
                  <Badge variant="default" class="bg-green-500">认证</Badge>
                </Label>
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" id="badge-featured"
                  :checked="selectedGame.badges?.includes('featured')"
                  @change="toggleBadge('featured')" class="rounded" />
                <Label for="badge-featured" class="cursor-pointer flex items-center gap-1">
                  <Badge variant="default" class="bg-purple-500">精选</Badge>
                </Label>
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" id="badge-trending"
                  :checked="selectedGame.badges?.includes('trending')"
                  @change="toggleBadge('trending')" class="rounded" />
                <Label for="badge-trending" class="cursor-pointer flex items-center gap-1">
                  <Badge variant="default" class="bg-orange-500">热门</Badge>
                </Label>
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" id="badge-new"
                  :checked="selectedGame.badges?.includes('new')"
                  @change="toggleBadge('new')" class="rounded" />
                <Label for="badge-new" class="cursor-pointer flex items-center gap-1">
                  <Badge variant="default" class="bg-cyan-500">新品</Badge>
                </Label>
              </div>
            </div>
            <Button size="sm" class="mt-3" @click="saveBadges" :disabled="savingBadges">
              <Loader2 v-if="savingBadges" class="mr-2 h-4 w-4 animate-spin" />
              保存徽章设置
            </Button>
          </div>

          <!-- 审核操作 -->
          <div class="border-t pt-4">
            <h4 class="font-medium mb-2">审核操作</h4>
            <div class="space-y-2">
              <div class="space-y-2">
                <Label>拒绝/下架理由</Label>
                <Textarea v-model="reviewNote" placeholder="输入拒绝或下架的理由..." class="min-h-[80px]" />
              </div>
              <div class="flex gap-2" v-if="selectedGame.status === 'pending'">
                <Button class="flex-1" :disabled="actingId === selectedGame.id" @click="approveApp(selectedGame, reviewNote)">
                  <Loader2 v-if="actingId === selectedGame.id" class="mr-2 h-4 w-4 animate-spin" />
                  <Check v-else class="mr-2 h-4 w-4" />通过上架
                </Button>
                <Button class="flex-1" variant="destructive" :disabled="actingId === selectedGame.id" @click="rejectApp(selectedGame, reviewNote)">
                  <Loader2 v-if="actingId === selectedGame.id" class="mr-2 h-4 w-4 animate-spin" />
                  <X v-else class="mr-2 h-4 w-4" />拒绝
                </Button>
              </div>
              <div v-if="selectedGame.status === 'published'">
                <Button class="w-full" variant="destructive" :disabled="actingId === selectedGame.id" @click="takedownApp(selectedGame, reviewNote)">
                  <Loader2 v-if="actingId === selectedGame.id" class="mr-2 h-4 w-4 animate-spin" />
                  <Ban v-else class="mr-2 h-4 w-4" />下架
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Package, Loader2, Check, X, Ban, Shield, Tags, Copy, ExternalLink } from 'lucide-vue-next'
import { osgamesApi, type OSGamesGame } from '@/api/osgames'

const loading = ref(false)
const games = ref<OSGamesGame[]>([])
const currentTab = ref('pending')
const showDetailDialog = ref(false)
const selectedGame = ref<OSGamesGame | null>(null)
const reviewNote = ref('')
const savingBadges = ref(false)
// 正在执行审核操作的游戏 id，用于禁用对应按钮并显示 spinner
const actingId = ref('')
// 待审核总数（独立于当前 Tab 列表加载，避免切换 Tab 后徽章数字失真）
const pendingTotal = ref(0)

const tabs = [
  { label: '待审核', value: 'pending' },
  { label: '已上架', value: 'published' },
  { label: '已拒绝', value: 'rejected' },
  { label: '全部', value: 'all' },
]

async function loadPendingTotal() {
  try {
    const res = await osgamesApi.adminPending('pending')
    pendingTotal.value = (res.data || []).length
  } catch {
    // 计数加载失败不阻塞页面，也不重复弹窗（loadGames 已提示错误）
  }
}

function switchTab(value: string) {
  currentTab.value = value
  loadGames()
}

async function loadGames() {
  loading.value = true
  try {
    const res = await osgamesApi.adminPending(currentTab.value)
    games.value = res.data || []
  } catch (e: any) {
    const errorMsg = e.response?.data?.error || e.message
    if (e.response?.status === 403) {
      alert('您没有管理员权限，无法访问审核页面')
    } else {
      alert('加载失败: ' + errorMsg)
    }
  } finally {
    loading.value = false
  }
}

function viewDetail(game: OSGamesGame) {
  selectedGame.value = game
  reviewNote.value = ''
  showDetailDialog.value = true
}

function copyLink(url: string) {
  navigator.clipboard.writeText(url).then(() => {
    alert('链接已复制: ' + url)
  }).catch(() => {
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

function toggleBadge(badge: string) {
  if (!selectedGame.value) return
  const badges = [...(selectedGame.value.badges || [])]
  const idx = badges.indexOf(badge)
  if (idx >= 0) {
    badges.splice(idx, 1)
  } else {
    badges.push(badge)
  }
  selectedGame.value = { ...selectedGame.value, badges }
}

async function saveBadges() {
  if (!selectedGame.value) return
  savingBadges.value = true
  try {
    await osgamesApi.adminBadges(selectedGame.value.id, { badges: selectedGame.value.badges || [] })
    alert('徽章设置已保存')
  } catch (e: any) {
    alert('保存失败: ' + (e.response?.data?.error || e.message))
  } finally {
    savingBadges.value = false
  }
}

// note/reason 由调用方显式传入：对话框传 reviewNote，列表快捷按钮传独立值，避免残留备注串到其它游戏
async function approveApp(game: OSGamesGame, note: string) {
  if (!confirm(`确定要通过 "${game.name}" 的上架申请吗？`)) return
  actingId.value = game.id
  try {
    await osgamesApi.adminApprove(game.id, { note })
    showDetailDialog.value = false
    await loadGames()
    loadPendingTotal()
  } catch (e: any) {
    alert('操作失败: ' + (e.response?.data?.error || e.message))
  } finally {
    actingId.value = ''
  }
}

async function rejectApp(game: OSGamesGame, reason: string) {
  if (!confirm(`确定要拒绝 "${game.name}" 的上架申请吗？`)) return
  actingId.value = game.id
  try {
    await osgamesApi.adminReject(game.id, { reason })
    showDetailDialog.value = false
    await loadGames()
    loadPendingTotal()
  } catch (e: any) {
    alert('操作失败: ' + (e.response?.data?.error || e.message))
  } finally {
    actingId.value = ''
  }
}

async function takedownApp(game: OSGamesGame, reason: string) {
  if (!confirm(`确定要下架 "${game.name}" 吗？`)) return
  actingId.value = game.id
  try {
    await osgamesApi.adminTakedown(game.id, { reason: reason || '管理员下架' })
    showDetailDialog.value = false
    await loadGames()
    loadPendingTotal()
  } catch (e: any) {
    alert('操作失败: ' + (e.response?.data?.error || e.message))
  } finally {
    actingId.value = ''
  }
}

// 快捷操作（列表中直接点击）：不读取对话框里的 reviewNote
function approveGame(game: OSGamesGame) {
  approveApp(game, '')
}

function rejectGame(game: OSGamesGame) {
  const reason = prompt('请输入拒绝理由')
  if (reason === null) return
  if (!reason.trim()) {
    alert('请输入拒绝理由')
    return
  }
  rejectApp(game, reason.trim())
}

function takedownGame(game: OSGamesGame) {
  takedownApp(game, '')
}

function getStatusName(s: string) {
  return { draft: '草稿', pending: '审核中', published: '已上架', rejected: '已拒绝', removed: '已下架' }[s] || s
}

function getStatusVariant(s: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { draft: 'secondary', pending: 'outline', published: 'default', rejected: 'destructive', removed: 'destructive' }
  return variants[s] || 'secondary'
}

function getPriceTypeName(type: string) {
  return { free: '免费', paid: '付费', donation: '捐赠支持' }[type] || type
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(() => {
  loadGames()
  loadPendingTotal()
})
</script>

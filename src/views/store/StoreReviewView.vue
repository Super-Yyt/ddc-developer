<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">管理商店</h1>
        <p class="text-muted-foreground mt-1">审核开发者提交的应用上架申请</p>
      </div>
      <div class="flex gap-2">
        <Badge variant="outline" class="text-sm">待审核: {{ pendingTotal }}</Badge>
      </div>
    </div>

    <!-- 筛选标签 -->
    <div class="flex gap-2">
      <Button v-for="tab in tabs" :key="tab.value" :variant="currentTab === tab.value ? 'default' : 'outline'" size="sm" @click="switchTab(tab.value)">
        {{ tab.label }}
      </Button>
    </div>

    <!-- 分类管理面板 -->
    <div v-if="currentTab === 'categories'" class="space-y-4">
      <!-- 顶部操作栏 -->
      <div class="flex items-center justify-between">
        <p class="text-sm text-muted-foreground">共 {{ categories.length }} 个分类</p>
        <Button size="sm" @click="openCategoryDialog()">
          <Plus class="mr-2 h-4 w-4" />添加分类
        </Button>
      </div>

      <!-- 分类列表 -->
      <div v-if="categoriesLoading" class="flex justify-center py-8">
        <Loader2 class="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
      <div v-else-if="categories.length === 0" class="text-center py-8 text-muted-foreground">
        <p>暂无分类</p>
      </div>
      <div v-else class="border rounded-lg divide-y">
        <div v-for="cat in categories" :key="cat.id" class="flex items-center justify-between p-4 hover:bg-muted/30">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-medium">{{ cat.icon || '📁' }} {{ cat.name }}</span>
              <Badge v-if="!cat.is_active" variant="secondary">已禁用</Badge>
            </div>
            <p class="text-xs text-muted-foreground mt-1">slug: {{ cat.slug }} · {{ cat.app_count }} 个应用</p>
            <p v-if="cat.description" class="text-xs text-muted-foreground">{{ cat.description }}</p>
          </div>
          <div class="flex items-center gap-1">
            <Button variant="ghost" size="icon" class="h-8 w-8" @click="openCategoryDialog(cat)">
              <Edit class="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" @click="deleteCategory(cat)">
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>

    <!-- 应用审核内容 -->
    <template v-if="currentTab !== 'categories'">
      <!-- 应用列表 -->
      <div v-if="loading" class="flex justify-center py-12">
        <Loader2 class="h-8 w-8 animate-spin" />
      </div>
      <div v-else-if="apps.length === 0" class="text-center py-12 text-muted-foreground">
        <Package class="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>暂无{{ currentTab === 'pending' ? '待审核' : currentTab === 'published' ? '已上架' : currentTab === 'rejected' ? '已拒绝' : '' }}的应用</p>
      </div>
      <div v-else class="space-y-4">
        <Card v-for="app in apps" :key="app.id" class="hover:shadow-md transition-shadow">
          <CardContent class="p-4">
            <div class="flex gap-4">
              <div class="h-16 w-16 rounded-xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                <img v-if="app.icon_url" :src="app.icon_url" class="w-full h-full object-contain" />
                <Package v-else class="h-7 w-7 text-muted-foreground" />
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <h3 class="font-semibold">{{ app.name }}</h3>
                  <Badge :variant="getStatusVariant(app.status)">{{ getStatusName(app.status) }}</Badge>
                  <Badge v-if="app.use_distribute" variant="outline">分发系统</Badge>
                </div>
                <p class="text-sm text-muted-foreground">{{ app.short_description }}</p>
                <div class="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                  <span>开发者: {{ app.developer_name }}</span>
                  <span>提交时间: {{ formatDate(app.created_at) }}</span>
                  <span v-if="app.current_version">版本: {{ app.current_version }}</span>
                </div>
              </div>
              <div class="flex flex-col gap-2">
                <Button size="sm" @click="viewDetail(app)">查看详情</Button>
                <template v-if="app.status === 'pending'">
                  <Button size="sm" variant="default" :disabled="actingId !== null" @click="approveApp(app)">
                    <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />
                    <Check v-else class="mr-1 h-3 w-3" />通过
                  </Button>
                  <Button size="sm" variant="destructive" :disabled="actingId !== null" @click="rejectApp(app, true)">
                    <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />
                    <X v-else class="mr-1 h-3 w-3" />拒绝
                  </Button>
                </template>
                <template v-if="app.status === 'published'">
                  <Button size="sm" variant="destructive" :disabled="actingId !== null" @click="takedownApp(app)">
                    <Loader2 v-if="actingId === app.id" class="mr-1 h-3 w-3 animate-spin" />
                    <Ban v-else class="mr-1 h-3 w-3" />撤销上架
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
            <DialogTitle>应用详情</DialogTitle>
          </DialogHeader>
          <div v-if="selectedApp" class="space-y-4 py-4">
            <div class="flex gap-4">
              <img v-if="selectedApp.icon_url" :src="selectedApp.icon_url" class="h-20 w-20 rounded-xl object-contain border" />
              <div>
                <h2 class="text-xl font-bold">{{ selectedApp.name }}</h2>
                <p class="text-muted-foreground">{{ selectedApp.subtitle }}</p>
                <div class="flex gap-2 mt-2">
                  <Badge>{{ selectedApp.developer_name }}</Badge>
                  <Badge variant="outline">{{ selectedApp.category_name }}</Badge>
                </div>
              </div>
            </div>

            <div class="border-t pt-4">
              <h4 class="font-medium mb-2">简短描述</h4>
              <p class="text-sm">{{ selectedApp.short_description }}</p>
            </div>

            <div class="border-t pt-4">
              <h4 class="font-medium mb-2">详细描述</h4>
              <p class="text-sm whitespace-pre-wrap">{{ selectedApp.description || '暂无' }}</p>
            </div>

            <div class="border-t pt-4">
              <h4 class="font-medium mb-2">下载信息</h4>
              <div class="space-y-2 text-sm">
                <p v-if="selectedApp.use_distribute"><Badge>使用分发系统</Badge></p>
                <p v-if="selectedApp.software_name">关联软件: {{ selectedApp.software_name }}</p>
                <p v-if="selectedApp.version_name">关联版本: {{ selectedApp.version_name }}</p>
                <p v-if="selectedApp.download_url">下载链接: <a :href="selectedApp.download_url" target="_blank" class="text-primary hover:underline">{{ selectedApp.download_url }}</a></p>
                <p>支持平台: {{ selectedApp.platforms?.join(', ') || '未指定' }}</p>
                <p>当前版本: {{ selectedApp.current_version || '-' }}</p>
                <p>价格: {{ selectedApp.is_free ? '免费' : `¥${selectedApp.price}` }}</p>
              </div>
            </div>

            <div v-if="selectedApp.screenshots?.length" class="border-t pt-4">
              <h4 class="font-medium mb-2">截图</h4>
              <div class="flex gap-2 overflow-x-auto">
                <img v-for="s in selectedApp.screenshots" :key="s.id" :src="s.image_url" class="h-32 rounded-lg border object-cover" />
              </div>
            </div>

            <!-- 徽章设置（仅管理员） -->
            <div class="border-t pt-4">
              <h4 class="font-medium mb-3">软件徽章设置</h4>
              <div class="flex flex-wrap gap-3">
                <div class="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="badge-official" 
                    :checked="selectedApp.badges?.includes('official')" 
                    @change="toggleBadge('official')"
                    class="rounded"
                  />
                  <Label for="badge-official" class="cursor-pointer flex items-center gap-1">
                    <Badge variant="default" class="bg-blue-500">官方</Badge>
                  </Label>
                </div>
                <div class="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="badge-verified" 
                    :checked="selectedApp.badges?.includes('verified')" 
                    @change="toggleBadge('verified')"
                    class="rounded"
                  />
                  <Label for="badge-verified" class="cursor-pointer flex items-center gap-1">
                    <Badge variant="default" class="bg-green-500">认证</Badge>
                  </Label>
                </div>
                <div class="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="badge-featured" 
                    :checked="selectedApp.badges?.includes('featured')" 
                    @change="toggleBadge('featured')"
                    class="rounded"
                  />
                  <Label for="badge-featured" class="cursor-pointer flex items-center gap-1">
                    <Badge variant="default" class="bg-purple-500">精选</Badge>
                  </Label>
                </div>
                <div class="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="badge-trending" 
                    :checked="selectedApp.badges?.includes('trending')" 
                    @change="toggleBadge('trending')"
                    class="rounded"
                  />
                  <Label for="badge-trending" class="cursor-pointer flex items-center gap-1">
                    <Badge variant="default" class="bg-orange-500">热门</Badge>
                  </Label>
                </div>
                <div class="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="badge-new" 
                    :checked="selectedApp.badges?.includes('new')" 
                    @change="toggleBadge('new')"
                    class="rounded"
                  />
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

            <div class="border-t pt-4">
              <h4 class="font-medium mb-2">审核操作</h4>
              <div class="space-y-2">
                <textarea v-model="reviewNote" class="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="拒绝/下架理由（可选）..." />
                <div class="flex gap-2" v-if="selectedApp.status === 'pending'">
                  <Button class="flex-1" :disabled="actingId !== null" @click="approveApp(selectedApp)">
                    <Loader2 v-if="actingId === selectedApp.id" class="mr-2 h-4 w-4 animate-spin" />
                    <Check v-else class="mr-2 h-4 w-4" />通过上架
                  </Button>
                  <Button class="flex-1" variant="destructive" :disabled="actingId !== null" @click="rejectApp(selectedApp)">
                    <Loader2 v-if="actingId === selectedApp.id" class="mr-2 h-4 w-4 animate-spin" />
                    <X v-else class="mr-2 h-4 w-4" />拒绝
                  </Button>
                </div>
                <div v-if="selectedApp.status === 'published'">
                  <Button class="w-full" variant="destructive" :disabled="actingId !== null" @click="takedownApp(selectedApp)">
                    <Loader2 v-if="actingId === selectedApp.id" class="mr-2 h-4 w-4 animate-spin" />
                    <Ban v-else class="mr-2 h-4 w-4" />撤销上架（整改）
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </template>

    <!-- 分类对话框 -->
    <Dialog :open="showCategoryDialog" @update:open="(v) => showCategoryDialog = v">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ editingCategory ? '编辑分类' : '添加分类' }}</DialogTitle>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>名称</Label>
            <Input v-model="categoryForm.name" placeholder="如：工具" />
          </div>
          <div class="space-y-2">
            <Label>网址标识</Label>
            <Input v-model="categoryForm.slug" placeholder="如：tools（URL 中使用）" />
          </div>
          <div class="space-y-2">
            <Label>图标</Label>
            <Input v-model="categoryForm.icon" placeholder="如：🔧 或 emoji" />
          </div>
          <div class="space-y-2">
            <Label>描述</Label>
            <Textarea v-model="categoryForm.description" placeholder="分类描述" />
          </div>
          <div class="space-y-2">
            <Label>排序</Label>
            <Input v-model="categoryForm.sort_order" type="number" placeholder="数字越小越靠前" />
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" v-model="categoryForm.is_active" id="cat-active" />
            <Label for="cat-active">启用</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showCategoryDialog = false">取消</Button>
          <Button @click="saveCategory" :disabled="!categoryForm.name">保存</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Package, Loader2, Check, X, Ban, Plus, Edit, Trash2 } from 'lucide-vue-next'
import { storeApi, type StoreApp, type StoreCategory } from '@/api/store'

// 应用审核相关状态
const loading = ref(false)
const apps = ref<StoreApp[]>([])
const currentTab = ref('pending')
const showDetailDialog = ref(false)
const selectedApp = ref<StoreApp | null>(null)
const reviewNote = ref('')
const savingBadges = ref(false)
const actingId = ref<string | null>(null)
const pendingTotal = ref(0)

// 分类管理相关状态
const categories = ref<(StoreCategory & { is_active?: boolean; sort_order?: number })[]>([])
const categoriesLoading = ref(false)
const showCategoryDialog = ref(false)
const editingCategory = ref<(StoreCategory & { is_active?: boolean; sort_order?: number }) | null>(null)
const categoryForm = ref({
  name: '',
  slug: '',
  icon: '',
  description: '',
  sort_order: 0,
  is_active: true,
})

const tabs = [
  { label: '待审核', value: 'pending' },
  { label: '已上架', value: 'published' },
  { label: '已拒绝', value: 'rejected' },
  { label: '全部', value: 'all' },
  { label: '分类管理', value: 'categories' },
]

// 统一错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any): string {
  const d = e?.response?.data
  if (typeof d === 'string') return d
  const picked = d?.error || d?.detail
  if (picked) return typeof picked === 'string' ? picked : JSON.stringify(picked)
  if (d && typeof d === 'object') return JSON.stringify(d)
  return e?.message || '请求失败'
}

// 顶部"待审核"计数：单独取 pending 列表长度（当前标签页可能不是 pending）
async function loadPendingTotal() {
  try {
    const res = await storeApi.adminApps('pending')
    pendingTotal.value = (res.data || []).length
  } catch (e) {
    // 403 等错误已由 loadApps 统一提示，这里只记录
    console.error('加载待审核数量失败:', e)
  }
}

function switchTab(value: string) {
  currentTab.value = value
  if (value === 'categories') {
    loadCategories()
  } else {
    loadApps()
  }
}

async function loadApps() {
  loading.value = true
  try {
    const res = await storeApi.adminApps(currentTab.value)
    apps.value = res.data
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

async function loadCategories() {
  categoriesLoading.value = true
  try {
    const res = await storeApi.categoryAdmin.list()
    categories.value = res.data
  } catch (e: any) {
    alert('加载分类失败: ' + (e.response?.data?.error || e.message))
  } finally {
    categoriesLoading.value = false
  }
}

function openCategoryDialog(cat?: (StoreCategory & { is_active?: boolean; sort_order?: number })) {
  if (cat) {
    editingCategory.value = cat
    categoryForm.value = {
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon || '',
      description: cat.description || '',
      sort_order: cat.sort_order ?? 0,
      is_active: cat.is_active ?? true,
    }
  } else {
    editingCategory.value = null
    categoryForm.value = {
      name: '',
      slug: '',
      icon: '',
      description: '',
      sort_order: 0,
      is_active: true,
    }
  }
  showCategoryDialog.value = true
}

async function saveCategory() {
  try {
    if (editingCategory.value) {
      await storeApi.categoryAdmin.update(editingCategory.value.id, categoryForm.value)
    } else {
      await storeApi.categoryAdmin.create(categoryForm.value)
    }
    showCategoryDialog.value = false
    await loadCategories()
  } catch (e: any) {
    alert('保存失败: ' + (e.response?.data?.error || e.message))
  }
}

async function deleteCategory(cat: (StoreCategory & { is_active?: boolean; sort_order?: number })) {
  if (!confirm(`确定要删除分类 "${cat.name}" 吗？`)) return
  try {
    await storeApi.categoryAdmin.delete(cat.id)
    await loadCategories()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.error || e.message))
  }
}

function viewDetail(app: StoreApp) {
  selectedApp.value = app
  reviewNote.value = ''
  showDetailDialog.value = true
}

function toggleBadge(badge: string) {
  if (!selectedApp.value) return
  const badges = selectedApp.value.badges || []
  const idx = badges.indexOf(badge)
  if (idx >= 0) {
    badges.splice(idx, 1)
  } else {
    badges.push(badge)
  }
  selectedApp.value = { ...selectedApp.value, badges }
}

async function saveBadges() {
  if (!selectedApp.value) return
  savingBadges.value = true
  try {
    await storeApi.updateAppBadges(selectedApp.value.id, { badges: selectedApp.value.badges || [] })
    alert('徽章设置已保存')
  } catch (e: any) {
    alert('保存失败: ' + (e.response?.data?.error || e.message))
  } finally {
    savingBadges.value = false
  }
}

async function approveApp(app: StoreApp) {
  if (!confirm(`确定要通过 "${app.name}" 的上架申请吗？`)) return
  if (actingId.value) return
  actingId.value = app.id
  try {
    await storeApi.adminApprove(app.id, { note: reviewNote.value })
    showDetailDialog.value = false
    await loadApps()
    await loadPendingTotal()
    alert('已通过')
  } catch (e: any) {
    alert('操作失败: ' + errMsg(e))
  } finally {
    actingId.value = null
  }
}

async function rejectApp(app: StoreApp, fromList = false) {
  // 列表级拒绝没有理由输入框，用 prompt 收集；对话框内沿用 reviewNote
  let reason = reviewNote.value
  if (fromList) {
    const input = prompt(`确定要拒绝 "${app.name}" 的上架申请吗？请输入拒绝理由：`)
    if (input === null) return
    reason = input.trim()
  } else {
    if (!confirm(`确定要拒绝 "${app.name}" 的上架申请吗？`)) return
  }
  if (actingId.value) return
  actingId.value = app.id
  try {
    await storeApi.adminReject(app.id, { reason })
    showDetailDialog.value = false
    await loadApps()
    await loadPendingTotal()
    alert('已拒绝')
  } catch (e: any) {
    alert('操作失败: ' + errMsg(e))
  } finally {
    actingId.value = null
  }
}

async function takedownApp(app: StoreApp) {
  if (!confirm(`确定要撤销 "${app.name}" 的上架吗？应用将需要整改后重新提交。`)) return
  if (actingId.value) return
  actingId.value = app.id
  try {
    await storeApi.adminTakedown(app.id, { reason: reviewNote.value || '管理员撤销上架，需要整改' })
    showDetailDialog.value = false
    await loadApps()
    await loadPendingTotal()
    alert('已撤销上架')
  } catch (e: any) {
    alert('操作失败: ' + errMsg(e))
  } finally {
    actingId.value = null
  }
}

function getStatusName(s: string) {
  return { draft: '草稿', pending: '审核中', published: '已上架', rejected: '已拒绝', removed: '已下架' }[s] || s
}

function getStatusVariant(s: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { draft: 'secondary', pending: 'outline', published: 'default', rejected: 'destructive', removed: 'destructive' }
  return variants[s] || 'secondary'
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('zh-CN')
}

onMounted(() => {
  loadApps()
  loadCategories()
  loadPendingTotal()
})
</script>

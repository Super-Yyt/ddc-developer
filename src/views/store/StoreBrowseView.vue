<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">Dynamic Store</h1>
      <p class="text-muted-foreground mt-1">发现优质应用</p>
    </div>

    <!-- 搜索和过滤 -->
    <div class="flex flex-col sm:flex-row gap-4">
      <div class="relative flex-1">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input v-model="searchQuery" placeholder="搜索应用..." class="pl-9" @input="debouncedSearch" />
      </div>
      <select v-model="selectedCategory" @change="resetAndLoad()" class="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
        <option value="">全部分类</option>
        <option v-for="cat in categories" :key="cat.slug" :value="cat.slug">{{ cat.name }} ({{ cat.app_count }})</option>
      </select>
      <select v-model="selectedPlatform" @change="resetAndLoad()" class="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
        <option value="">全部平台</option>
        <option value="windows">Windows</option>
        <option value="macos">macOS</option>
        <option value="linux">Linux</option>
        <option value="android">Android</option>
        <option value="ios">iOS</option>
      </select>
      <select v-model="sortBy" @change="resetAndLoad()" class="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
        <option value="-published_at">最新上架</option>
        <option value="-download_count">最多下载</option>
        <option value="-rating_average">最高评分</option>
      </select>
    </div>

    <!-- 精选应用 -->
    <div v-if="!searchQuery.trim() && !selectedCategory && !selectedPlatform && page === 1">
      <h2 class="text-xl font-semibold mb-4 flex items-center gap-2"><Star class="h-5 w-5 text-yellow-500" />精选推荐</h2>
      <div v-if="featuredLoading" class="flex justify-center py-8"><Loader2 class="h-8 w-8 animate-spin" /></div>
      <div v-else-if="featuredApps.length > 0" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <div v-for="app in featuredApps" :key="app.id" class="group cursor-pointer" @click="router.push(`/store/${app.id}`)">
          <div class="aspect-square rounded-xl border bg-muted/50 flex items-center justify-center overflow-hidden mb-2 group-hover:border-primary transition-colors">
            <img v-if="app.icon_url" :src="app.icon_url" class="w-20 h-20 object-contain" />
            <Package v-else class="h-12 w-12 text-muted-foreground" />
          </div>
          <p class="font-medium text-sm truncate">{{ app.name }}</p>
          <p class="text-xs text-muted-foreground truncate">{{ app.developer_name }}</p>
          <div class="flex items-center gap-1 mt-1">
            <div class="flex">
              <Star v-for="i in 5" :key="i" class="h-3 w-3" :class="i <= Math.round(app.rating_average) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'" />
            </div>
            <span class="text-xs text-muted-foreground">{{ app.rating_count }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 应用列表 -->
    <div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-semibold">全部应用</h2>
        <span class="text-sm text-muted-foreground">共 {{ totalCount }} 个应用</span>
      </div>
      <div v-if="loading" class="flex justify-center py-12"><Loader2 class="h-8 w-8 animate-spin" /></div>
      <div v-else-if="error" class="text-center py-12 text-muted-foreground">
        <p class="text-destructive">{{ error }}</p>
        <Button variant="outline" class="mt-4" @click="loadApps()">重试</Button>
      </div>
      <div v-else-if="apps.length === 0" class="text-center py-12 text-muted-foreground">
        <Package class="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>暂无应用</p>
      </div>
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-for="app in apps" :key="app.id" class="group border rounded-xl p-4 hover:shadow-md transition-all cursor-pointer" @click="router.push(`/store/${app.id}`)">
          <div class="flex gap-4">
            <div class="h-16 w-16 rounded-xl bg-muted/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img v-if="app.icon_url" :src="app.icon_url" class="w-full h-full object-contain" />
              <Package v-else class="h-8 w-8 text-muted-foreground" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold truncate">{{ app.name }}</h3>
                <Badge v-if="app.is_free" variant="secondary" class="text-xs">免费</Badge>
              </div>
              <p class="text-sm text-muted-foreground truncate">{{ app.subtitle || app.short_description }}</p>
              <p class="text-xs text-muted-foreground mt-1">{{ app.developer_name }}</p>
            </div>
          </div>
          <div class="flex items-center justify-between mt-3 pt-3 border-t">
            <div class="flex items-center gap-1">
              <Star class="h-4 w-4 text-yellow-500 fill-yellow-500" />
              <span class="text-sm font-medium">{{ app.rating_average }}</span>
              <span class="text-xs text-muted-foreground">({{ app.rating_count }})</span>
            </div>
            <div class="flex items-center gap-3 text-xs text-muted-foreground">
              <span class="flex items-center gap-1"><Download class="h-3 w-3" />{{ formatNumber(app.download_count) }}</span>
              <span v-if="app.current_version" class="px-1.5 py-0.5 rounded bg-muted">v{{ app.current_version }}</span>
            </div>
          </div>
          <div class="mt-3" @click.stop>
            <Button variant="outline" size="sm" class="w-full" @click="router.push(`/store/${app.id}`)">
              查看详情
            </Button>
          </div>
        </div>
      </div>
      <!-- 分页 -->
      <div v-if="totalCount > pageSize" class="flex justify-center mt-6 gap-2">
        <Button variant="outline" size="sm" :disabled="page <= 1" @click="page--; loadApps()">上一页</Button>
        <span class="text-sm text-muted-foreground self-center">第 {{ page }} / {{ totalPages }} 页</span>
        <Button variant="outline" size="sm" :disabled="page >= totalPages" @click="page++; loadApps()">下一页</Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, Star, Package, Download, Loader2 } from 'lucide-vue-next'
import { storeApi, type StoreApp, type StoreCategory } from '@/api/store'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const featuredLoading = ref(true)
const apps = ref<StoreApp[]>([])
const featuredApps = ref<StoreApp[]>([])
const categories = ref<StoreCategory[]>([])
const searchQuery = ref('')
const selectedCategory = ref('')
const selectedPlatform = ref('')
const sortBy = ref('-published_at')
const page = ref(1)
const pageSize = 18
const totalCount = ref(0)

const totalPages = computed(() => Math.ceil(totalCount.value / pageSize))

let searchTimer: ReturnType<typeof setTimeout> | null = null
function debouncedSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 1; loadApps() }, 300)
}

onUnmounted(() => {
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null }
})

// 筛选条件变化：回到第 1 页再加载
function resetAndLoad() {
  page.value = 1
  loadApps()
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

// 请求序号：只接受最后一次发起的请求的结果，避免并发响应错乱
let seq = 0
async function loadApps() {
  const cur = ++seq
  loading.value = true
  error.value = ''
  try {
    const params: Record<string, string> = { page: String(page.value), ordering: sortBy.value }
    if (searchQuery.value) params.search = searchQuery.value
    if (selectedCategory.value) params.category = selectedCategory.value
    if (selectedPlatform.value) params.platform = selectedPlatform.value
    const res = await storeApi.apps(params)
    if (cur !== seq) return
    apps.value = res.data.results || res.data
    totalCount.value = res.data.count || apps.value.length
    await nextTick()
  } catch (e) {
    if (cur !== seq) return
    console.error('加载应用列表失败:', e)
    error.value = '应用列表加载失败：' + errMsg(e)
  } finally {
    if (cur === seq) loading.value = false
  }
}

async function loadFeatured() {
  featuredLoading.value = true
  try {
    const res = await storeApi.featured()
    featuredApps.value = res.data
    await nextTick()
  } catch (e) {
    console.error('加载精选应用失败:', e)
    featuredApps.value = []
  } finally {
    featuredLoading.value = false
  }
}

async function loadCategories() {
  try {
    const res = await storeApi.categories()
    categories.value = res.data
  } catch (e) {
    console.error('加载分类失败:', e)
  }
}

function formatNumber(num: number) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

onMounted(() => {
  loadCategories()
  loadApps()
  loadFeatured()
})
</script>

<template>
  <div class="max-w-7xl mx-auto p-6 space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-lg font-semibold">自定义卡片</h1>
        <p class="text-sm text-muted-foreground">
          {{ widgets.length }} 个卡片 · 手写 JS 处理数据，浏览器沙箱执行
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Button variant="outline" size="sm" @click="refreshAll" :disabled="refreshing">
          <RefreshCw v-if="refreshing" class="w-4 h-4 mr-2 animate-spin" />
          <RefreshCw v-else class="w-4 h-4 mr-2" />
          刷新
        </Button>
        <Button size="sm" @click="createWidget">
          <Plus class="w-4 h-4 mr-2" />
          新建卡片
        </Button>
      </div>
    </div>

    <div v-if="loading && widgets.length === 0" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="i in 3" :key="i" class="h-40 rounded-xl border bg-muted/30 animate-pulse" />
    </div>

    <div v-else-if="loadError" class="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive">
      <span>加载卡片失败：{{ loadError }}</span>
      <Button size="sm" variant="outline" @click="load">重试</Button>
    </div>

    <div v-else-if="widgets.length === 0" class="border rounded-xl p-12 text-center text-muted-foreground text-sm">
      还没有自定义卡片，点击「新建卡片」用 JS 定义你的第一个遥测视图
    </div>

    <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="w in widgets" :key="w.id" class="space-y-2">
        <WidgetRenderer :widget="w" :software="softwareId" :refresh-key="refreshKey" />
        <div class="flex justify-end gap-1">
          <Button variant="ghost" size="sm" @click="editWidget(w.id)">编辑</Button>
          <Button variant="ghost" size="sm" class="text-destructive" :disabled="removingId === w.id" @click="removeWidget(w.id)">
            删除
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, RefreshCw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { widgetsApi, type TelemetryWidget } from '@/api/telemetryWidget'
import WidgetRenderer from './components/widgets/WidgetRenderer.vue'

const route = useRoute()
const router = useRouter()
const softwareId = computed(() => (route.query.software as string) || '')

const widgets = ref<TelemetryWidget[]>([])
const loading = ref(false)
const loadError = ref<string | null>(null)
const removingId = ref<string | null>(null)
const refreshing = ref(false)
const refreshKey = ref(0)

// 统一提取后端错误文案：error / detail / 整个响应对象 / Error.message
function getErrMsg(e: unknown): string {
  const resp = (e as any)?.response?.data
  if (resp && typeof resp === 'object') {
    if (resp.error) return typeof resp.error === 'string' ? resp.error : JSON.stringify(resp.error)
    if (resp.detail) return typeof resp.detail === 'string' ? resp.detail : JSON.stringify(resp.detail)
    try { return JSON.stringify(resp) } catch { /* 忽略序列化失败 */ }
  }
  return e instanceof Error ? e.message : String(e)
}

async function load() {
  if (!softwareId.value) return
  loading.value = true
  loadError.value = null
  try {
    const resp = await widgetsApi.list(softwareId.value)
    // 后端列表接口当前未按 software 过滤，客户端再兜底过滤一次，避免混入其他软件的卡片
    widgets.value = (resp.data || [])
      .filter((w) => w.is_active && String(w.software) === String(softwareId.value))
  } catch (e) {
    loadError.value = getErrMsg(e)
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  refreshing.value = true
  refreshKey.value++
  try {
    await load()
  } finally {
    refreshing.value = false
  }
}

function createWidget() {
  router.push({ name: 'telemetry-widget-editor', query: { software: softwareId.value } })
}

function editWidget(id: string) {
  router.push({ name: 'telemetry-widget-editor', params: { id }, query: { software: softwareId.value } })
}

async function removeWidget(id: string) {
  if (!confirm('确定删除该卡片？')) return
  removingId.value = id
  try {
    await widgetsApi.remove(id)
    await load()
  } catch (e) {
    loadError.value = '删除失败：' + getErrMsg(e)
  } finally {
    removingId.value = null
  }
}

onMounted(load)
</script>

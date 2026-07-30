<template>
  <div class="fixed inset-0 bg-gray-950 z-50 flex flex-col">
    <!-- 顶部工具栏 -->
    <header class="bg-gray-900 border-b border-gray-800 px-6 py-4 flex-shrink-0">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-xl font-bold text-white flex items-center gap-3">
            <LayoutDashboard class="w-6 h-6 text-purple-500" />
            可视化指标总览
          </h2>
          <p class="text-sm text-gray-400 mt-1">同时监控 {{ metrics.length }} 个自定义指标</p>
        </div>

        <div class="flex items-center gap-3">
          <!-- 自动刷新开关 -->
          <label class="flex items-center gap-2 cursor-pointer">
            <span class="text-sm text-gray-400">自动刷新</span>
            <button
              @click="autoRefresh = !autoRefresh"
              :class="[
                'relative w-10 h-5 rounded-full transition-colors',
                autoRefresh ? 'bg-purple-600' : 'bg-gray-700'
              ]"
            >
              <span 
                :class="[
                  'absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform',
                  autoRefresh ? 'right-0.5' : 'left-0.5'
                ]"
              ></span>
            </button>
          </label>

          <!-- 刷新间隔选择 -->
          <select 
            v-if="autoRefresh"
            v-model="refreshInterval"
            class="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm"
          >
            <option :value="5">5 秒</option>
            <option :value="10">10 秒</option>
            <option :value="30">30 秒</option>
            <option :value="60">60 秒</option>
          </select>

          <!-- 手动刷新按钮 -->
          <button
            @click="$emit('refresh')"
            :disabled="isRefreshing"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Loader2 v-if="isRefreshing" class="w-4 h-4 animate-spin" />
            <RefreshCw v-else class="w-4 h-4" />
            刷新全部
          </button>

          <!-- 关闭按钮 -->
          <button
            @click="$emit('close')"
            class="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X class="w-5 h-5 text-gray-400 hover:text-white" />
          </button>
        </div>
      </div>

      <!-- 状态信息栏 -->
      <div class="flex items-center gap-6 mt-3 text-xs text-gray-500">
        <span>📊 指标数量: <strong class="text-white">{{ metrics.length }}</strong></span>
        <span>✅ 已执行: <strong class="text-green-400">{{ executedCount }}</strong></span>
        <span>⏳ 执行中: <strong class="text-yellow-400">{{ executingCount }}</strong></span>
        <span v-if="autoRefresh">🔄 下次刷新: <strong class="text-cyan-400">{{ nextRefreshCountdown }}s</strong></span>
      </div>
    </header>

    <!-- 图表网格区域 -->
    <main class="flex-1 overflow-auto p-6">
      <div 
        class="grid gap-6 h-full"
        :style="{ gridTemplateColumns: `repeat(${gridColumns}, 1fr)` }"
      >
        <div
          v-for="metric in metrics"
          :key="metric.id"
          class="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden flex flex-col hover:border-purple-500/30 transition-all duration-300"
        >
          <!-- 卡片头部 -->
          <div class="px-4 py-3 border-b border-gray-800 flex items-center justify-between bg-gray-900/80">
            <div class="flex items-center gap-3 min-w-0">
              <h3 class="font-semibold text-white truncate">{{ metric.name }}</h3>
              <span 
                :class="[
                  'inline-flex items-center px-2 py-0.5 rounded-full text-xs',
                  metric.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-700 text-gray-400'
                ]"
              >
                {{ metric.is_active ? '●' : '○' }}
              </span>
            </div>

            <div class="flex items-center gap-2 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                @click="$emit('view-detail', metric)"
                class="p-1.5 hover:bg-gray-800 rounded transition-colors"
                title="查看详情"
              >
                <Eye class="w-4 h-4 text-blue-400" />
              </button>
              <button
                @click="openEditor(metric)"
                class="p-1.5 hover:bg-gray-800 rounded transition-colors"
                title="编辑"
              >
                <Pencil class="w-4 h-4 text-yellow-400" />
              </button>
            </div>
          </div>

          <!-- 图表内容区 -->
          <div class="flex-1 p-4 bg-gray-950/30 min-h-[250px] relative">
            <!-- 加载状态 -->
            <div v-if="isExecuting?.has(metric.id)" class="absolute inset-0 flex items-center justify-center bg-gray-950/60 z-10">
              <div class="text-center">
                <Loader2 class="w-8 h-8 animate-spin text-purple-500 mx-auto mb-2" />
                <span class="text-sm text-gray-400">执行中...</span>
              </div>
            </div>

            <!-- 错误状态 -->
            <div v-else-if="executionResults[metric.id]?.error" class="flex items-center justify-center h-full text-red-400">
              <AlertCircle class="w-8 h-8 mr-2" />
              <span class="text-sm">执行失败</span>
            </div>

            <!-- 无数据状态 -->
            <div v-else-if="!executionResults[metric.id]" class="flex items-center justify-center h-full text-gray-600 text-sm">
              点击"刷新全部"获取数据
            </div>

            <!-- 图表展示 -->
            <MetricChartViewer
              v-else
              :result="executionResults[metric.id]"
              :metric="metric"
              :height="220"
              :show-controls="true"
            />

            <!-- 快速操作覆盖层（右下角） -->
            <div 
              v-if="executionResults[metric.id] && !executionResults[metric.id]?.error"
              class="absolute bottom-3 right-3 flex gap-1 z-20"
            >
              <button
                @click="$emit('view-detail', metric)"
                class="px-3 py-1.5 bg-blue-600/90 hover:bg-blue-600 rounded-lg text-xs font-medium transition-colors shadow-lg"
              >
                详情
              </button>
            </div>
          </div>

          <!-- 底部数据摘要 -->
          <div 
            v-if="executionResults[metric.id] && !executionResults[metric.id]?.error"
            class="px-4 py-2 bg-gray-900/60 border-t border-gray-800"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="text-gray-400">
                最后更新: {{ formatTime(new Date()) }}
              </span>
              
              <span class="font-mono text-white">
                <template v-if="typeof executionResults[metric.id].value === 'number'">
                  {{ executionResults[metric.id].formatted || executionResults[metric.id].value.toFixed(2) }}
                  <span v-if="executionResults[metric.id].unit" class="ml-1 text-gray-500">{{ executionResults[metric.id].unit }}</span>
                </template>
                <template v-else-if="Array.isArray(executionResults[metric.id].chartData)">
                  {{ executionResults[metric.id].chartData.length }} 个数据点
                </template>
                <template v-else>
                  数据已加载
                </template>
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 底部状态栏 -->
    <footer class="bg-gray-900 border-t border-gray-800 px-6 py-2 flex-shrink-0">
      <div class="flex items-center justify-between text-xs text-gray-500">
        <span>按 ESC 退出全屏模式</span>
        <span>{{ new Date().toLocaleString('zh-CN') }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  X, LayoutDashboard, Loader2, RefreshCw,
  Eye, Pencil, AlertCircle
} from 'lucide-vue-next'
import { type VisualMetric } from '@/api/visualMetric'
import MetricChartViewer from './MetricChartViewer.vue'

const props = defineProps<{
  metrics: VisualMetric[]
  executionResults: Record<string, any>
  isExecuting?: Set<string>
}>()

const emit = defineEmits(['close', 'refresh', 'view-detail'])

// 状态
const autoRefresh = ref(false)
const refreshInterval = ref(10)
const isRefreshing = ref(false)
const nextRefreshCountdown = ref(refreshInterval.value)

// 计算属性
const gridColumns = computed(() => {
  const count = props.metrics.length
  if (count <= 1) return 1
  if (count <= 2) return 2
  if (count <= 4) return 2
  return Math.min(count, 4) // 最多 4 列
})

const executedCount = computed(() => {
  return Object.values(props.executionResults).filter(r => r && !r.error).length
})

const executingCount = computed(() => {
  return props.isExecuting?.size || 0
})

// 自动刷新定时器
let refreshTimer: ReturnType<typeof setInterval> | null = null
let countdownTimer: ReturnType<typeof setInterval> | null = null

function startAutoRefresh() {
  stopAutoRefresh()
  
  if (!autoRefresh.value) return

  // 倒计时显示
  countdownTimer = setInterval(() => {
    nextRefreshCountdown.value--
    if (nextRefreshCountdown.value <= 0) {
      nextRefreshCountdown.value = refreshInterval.value
      emit('refresh')
    }
  }, 1000)

  // 定时刷新
  refreshTimer = setInterval(() => {
    emit('refresh')
  }, refreshInterval.value * 1000)
}

function stopAutoRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  nextRefreshCountdown.value = refreshInterval.value
}

// 监听自动刷新开关和间隔变化
watch(autoRefresh, () => {
  nextRefreshCountdown.value = refreshInterval.value
  startAutoRefresh()
})

watch(refreshInterval, () => {
  nextRefreshCountdown.value = refreshInterval.value
  startAutoRefresh()
})

// 键盘事件处理
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    emit('close')
  }
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function openEditor(metric: VisualMetric) {
  emit('close') // 先关闭全屏视图
  setTimeout(() => {
    window.location.href = `/dashboard/telemetry/visual-editor/${metric.id}`
  }, 100)
}

// 生命周期
onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
  startAutoRefresh()
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  stopAutoRefresh()
})
</script>

<style scoped>
.grid {
  grid-template-rows: auto;
}
</style>

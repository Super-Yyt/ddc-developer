<template>
  <div class="h-full flex flex-col bg-background text-foreground">
    <!-- 顶部工具栏 -->
    <header class="border-b bg-card px-6 py-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold flex items-center gap-3">
            <BarChart3 class="w-8 h-8 text-primary" />
            可视化指标管理
          </h1>
          <p class="text-sm text-muted-foreground mt-1">创建和管理自定义遥测数据可视化</p>
        </div>

        <div class="flex items-center gap-3">
          <!-- 调试开关 🆕 -->
          <Button 
            variant="outline" 
            size="sm" 
            @click="toggleDebug"
            :class="{ 'bg-primary/10 border-primary': debug.enabled }"
            title="切换调试模式"
          >
            <Bug v-if="!debug.enabled" class="w-4 h-4" />
            <BugOff v-else class="w-4 h-4" />
            {{ debug.enabled ? '调试中' : '' }}
          </Button>

          <!-- 视图切换 -->
          <div class="flex bg-muted rounded-lg p-1">
            <Button
              variant="ghost"
              size="sm"
              @click="viewMode = 'grid'"
              :class="[viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground']"
              class="h-7 px-3"
            >
              <LayoutGrid class="w-4 h-4 mr-1" />
              网格
            </Button>
            <Button
              variant="ghost"
              size="sm"
              @click="viewMode = 'list'"
              :class="[viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground']"
              class="h-7 px-3"
            >
              <List class="w-4 h-4 mr-1" />
              列表
            </Button>
          </div>

          <!-- 全屏多图按钮 -->
          <Button
            v-if="metrics.length > 0"
            variant="secondary"
            size="sm"
            @click="showFullscreenCharts = true"
          >
            <Maximize2 class="w-4 h-4 mr-1" />
            全屏多图 ({{ metrics.length }})
          </Button>

          <!-- 创建新指标 -->
          <Button size="sm" @click="createNewMetric">
            <Plus class="w-4 h-4 mr-1" />
            新建指标
          </Button>
        </div>
      </div>

      <!-- 搜索和筛选 -->
      <div class="flex items-center gap-4 mt-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            v-model="searchQuery"
            placeholder="搜索指标名称..."
            class="pl-9"
          />
        </div>

        <Select v-model="filterStatus">
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部状态</SelectItem>
            <SelectItem value="active">已激活</SelectItem>
            <SelectItem value="inactive">未激活</SelectItem>
          </SelectContent>
        </Select>
        
        <!-- 统计信息 -->
        <Badge variant="secondary" className="ml-auto">
          共 {{ filteredMetrics.length }} 个指标
        </Badge>
      </div>
    </header>

    <!-- 主内容区 -->
    <main className="flex-1 overflow-auto p-6">
      <!-- 加载状态 -->
      <div v-if="loading" className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">加载中...</span>
      </div>

      <!-- 空状态 -->
      <div v-else-if="filteredMetrics.length === 0" className="flex flex-col items-center justify-center h-96 text-muted-foreground">
        <BarChart3 className="w-24 h-24 mb-4 opacity-30" />
        <h3 className="text-xl font-medium mb-2">暂无可视化指标</h3>
        <p className="mb-6">点击上方"新建指标"按钮创建你的第一个自定义可视化</p>
        <Button @click="createNewMetric">
          <Plus className="w-5 h-5 mr-2" />
          创建第一个指标
        </Button>
      </div>

      <!-- 网格视图 -->
      <div v-else-if="viewMode === 'grid'" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <MetricCard
          v-for="metric in filteredMetrics"
          :key="metric.id"
          :metric="metric"
          :execution-results="executionResults[metric.id]"
          :is-executing="executingMetrics.has(metric.id)"
          @edit="editMetric(metric)"
          @delete="confirmDelete(metric)"
          @duplicate="duplicateMetric(metric)"
          @execute="executeMetric(metric)"
          @view-detail="viewDetail(metric)"
          @toggle-active="toggleActive(metric)"
        />
      </div>

      <!-- 列表视图 -->
      <div v-else className="space-y-3">
        <MetricListItem
          v-for="metric in filteredMetrics"
          :key="metric.id"
          :metric="metric"
          :execution-result="executionResults[metric.id]"
          :is-executing="executingMetrics.has(metric.id)"
          @edit="editMetric(metric)"
          @delete="confirmDelete(metric)"
          @duplicate="duplicateMetric(metric)"
          @execute="executeMetric(metric)"
          @view-detail="viewDetail(metric)"
          @toggle-active="toggleActive(metric)"
        />
      </div>
    </main>

    <!-- 编辑器对话框（独立窗口） -->
    <Dialog :open="showEditor" @update:open="showEditor = $event" className="max-w-[95vw] max-h-[95vh]">
      <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 border-b flex-shrink-0">
          <DialogTitle className="text-lg font-semibold">
            {{ editingMetric?.id ? '编辑指标' : '创建新指标' }}
          </DialogTitle>
          <DialogDescription>使用拖拽积木构建你的可视化数据流</DialogDescription>
        </DialogHeader>

        <VisualMetricEditor
          v-if="showEditor"
          :metric-id="editingMetric?.id"
          @saved="handleEditorSaved"
          @cancel="showEditor = false"
          className="h-[calc(95vh-120px)]"
        />
      </DialogContent>
    </Dialog>

    <!-- 详情对话框 -->
    <Dialog :open="!!selectedMetricForDetail" @update:open="selectedMetricForDetail = null" className="max-w-4xl">
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader className="p-6 border-b">
          <DialogTitle className="text-xl font-semibold">{{ selectedMetricForDetail?.name }}</DialogTitle>
          <DialogDescription>{{ selectedMetricForDetail?.description || '无描述' }}</DialogDescription>
        </DialogHeader>

        <div v-if="selectedMetricForDetail" className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          <!-- 完整图表展示 -->
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">数据图表</CardTitle>
            </CardHeader>
            <CardContent>
              <MetricChartViewer
                :result="executionResults[selectedMetricForDetail.id]"
                :metric="selectedMetricForDetail"
                :height="300"
              />
            </CardContent>
          </Card>

          <!-- 详细数据表格 -->
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">执行结果数据</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto max-h-60">{{ JSON.stringify(executionResults[selectedMetricForDetail.id], null, 2) }}</pre>
            </CardContent>
          </Card>

          <!-- 节点信息 -->
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">节点配置</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">节点数量:</span>
                  <Badge variant="outline">{{ selectedMetricForDetail.canvas_config?.nodes?.length || 0 }}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">连接数量:</span>
                  <Badge variant="outline">{{ selectedMetricForDetail.canvas_config?.connections?.length || 0 }}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">自动刷新:</span>
                  <Badge :variant="selectedMetricForDetail.auto_refresh ? 'default' : 'secondary'">
                    {{ selectedMetricForDetail.auto_refresh ? `每 ${selectedMetricForDetail.refresh_interval}s` : '关闭' }}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">最后更新:</span>
                  <span className="font-mono">{{ formatTime(selectedMetricForDetail.updated_at) }}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>

    <!-- 删除确认对话框 -->
    <Dialog :open="!!metricToDelete" @update:open="metricToDelete = null">
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>确认删除</DialogTitle>
          <DialogDescription>
            确定要删除指标 "<span className="text-destructive font-medium">{{ metricToDelete?.name }}</span>" 吗？此操作不可撤销。
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" @click="metricToDelete = null">取消</Button>
          <Button variant="destructive" @click="deleteMetricConfirmed" :disabled="deleting">
            <Loader2 v-if="deleting" className="w-4 h-4 mr-2 animate-spin" />
            删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 全屏多图视图 -->
    <FullscreenChartsView
      v-if="showFullscreenCharts"
      :metrics="filteredMetrics"
      :execution-results="executionResults"
      :is-executing="executingMetrics"
      @close="showFullscreenCharts = false"
      @refresh="refreshAllMetrics"
      @view-detail="viewDetail"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  BarChart3, Plus, Search, LayoutGrid, List, Maximize2,
  Loader2, Bug, BugOff
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter
} from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { visualMetricApi, type VisualMetric } from '@/api/visualMetric'
import MetricCard from './components/MetricCard.vue'
import MetricListItem from './components/MetricListItem.vue'
import MetricChartViewer from './components/MetricChartViewer.vue'
import VisualMetricEditor from './VisualMetricEditor.vue'
import FullscreenChartsView from './components/FullscreenChartsView.vue'
import { executeVisualMetric } from './utils/executionEngine'
import { debug } from './utils/debug'

const router = useRouter()

// 状态
const loading = ref(true)
const metrics = ref<VisualMetric[]>([])
const searchQuery = ref('')
const filterStatus = ref('all')
const viewMode = ref<'grid' | 'list'>('grid')
const showEditor = ref(false)
const editingMetric = ref<VisualMetric | null>(null)
const selectedMetricForDetail = ref<VisualMetric | null>(null)
const metricToDelete = ref<VisualMetric | null>(null)
const deleting = ref(false)
const showFullscreenCharts = ref(false)

// 执行结果缓存
const executionResults = ref<Record<string, any>>({})
const executingMetrics = ref(new Set<string>())

// 计算属性
const filteredMetrics = computed(() => {
  let result = metrics.value

  // 搜索过滤
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(m =>
      m.name.toLowerCase().includes(query) ||
      m.description?.toLowerCase().includes(query)
    )
  }

  // 状态过滤
  if (filterStatus.value !== 'all') {
    result = result.filter(m =>
      filterStatus.value === 'active' ? m.is_active : !m.is_active
    )
  }

  return result
})

// 方法
function toggleDebug() {
  debug.toggle()
}

async function loadMetrics() {
  loading.value = true
  try {
    const response = await visualMetricApi.list()
    metrics.value = Array.isArray(response.data) ? response.data : []
    debug.log(`加载了 ${metrics.value.length} 个指标`)
  } catch (error: any) {
    debug.error('加载失败:', error)
  } finally {
    loading.value = false
  }
}

function createNewMetric() {
  editingMetric.value = null
  showEditor.value = true
}

function editMetric(metric: VisualMetric) {
  editingMetric.value = metric
  showEditor.value = true
}

function confirmDelete(metric: VisualMetric) {
  metricToDelete.value = metric
}

async function deleteMetricConfirmed() {
  if (!metricToDelete.value || deleting.value) return

  deleting.value = true
  try {
    await visualMetricApi.delete(metricToDelete.value.id)
    metrics.value = metrics.value.filter(m => m.id !== metricToDelete.value!.id)
    delete executionResults.value[metricToDelete.value!.id]
    debug.log(`已删除指标: ${metricToDelete.value.name}`)
    metricToDelete.value = null
  } catch (error: any) {
    debug.error('删除失败:', error)
    alert('删除失败: ' + (error.response?.data?.detail || error.message))
  } finally {
    deleting.value = false
  }
}

async function duplicateMetric(metric: VisualMetric) {
  try {
    const response = await visualMetricApi.duplicate(metric.id)
    if (response.data) {
      metrics.value.unshift(response.data)
      debug.log(`复制成功: ${response.data.name}`)
    }
  } catch (error: any) {
    debug.error('复制失败:', error)
    alert('复制失败: ' + (error.response?.data?.detail || error.message))
  }
}

async function executeMetric(metric: VisualMetric) {
  if (executingMetrics.value.has(metric.id)) return

  executingMetrics.value.add(metric.id)
  try {
    debug.log(`开始执行指标: ${metric.name}`)
    
    // 使用前端执行引擎（无需后端权限）
    const result = await executeVisualMetric(metric)
    
    executionResults.value[metric.id] = result
    debug.log(`执行成功: ${metric.name}`, result)
  } catch (error: any) {
    debug.error('执行失败:', error)
    executionResults.value[metric.id] = { 
      type: 'error', 
      error: error.message || '执行失败，请检查节点配置' 
    }
  } finally {
    executingMetrics.value.delete(metric.id)
  }
}

async function toggleActive(metric: VisualMetric) {
  try {
    const updated = await visualMetricApi.update(metric.id, { is_active: !metric.is_active })
    Object.assign(metric, updated.data)
    debug.log(`更新状态: ${metric.name} → ${metric.is_active ? '激活' : '停用'}`)
  } catch (error: any) {
    debug.error('更新状态失败:', error)
  }
}

function viewDetail(metric: VisualMetric) {
  // 先确保有执行结果
  if (!executionResults.value[metric.id]) {
    executeMetric(metric)
  }
  selectedMetricForDetail.value = metric
}

function handleEditorSaved(savedMetric: VisualMetric) {
  debug.log('收到编辑器保存事件:', savedMetric.name, '(ID:', savedMetric.id + ')')
  
  showEditor.value = false
  
  // 如果是新建的，添加到列表；如果是更新的，替换
  const index = metrics.value.findIndex(m => m.id === savedMetric.id)
  if (index >= 0) {
    metrics.value[index] = savedMetric
    debug.log(`已更新现有指标: ${savedMetric.name}`)
  } else {
    metrics.value.unshift(savedMetric)
    debug.log(`新指标已添加到列表: ${savedMetric.name}`)
    debug.log(`   当前共有 ${metrics.value.length} 个指标`)
  }

  // 自动执行一次以获取初始数据（延迟一点以确保 UI 更新）
  setTimeout(() => {
    executeMetric(savedMetric)
  }, 500)
  
  debug.log(`指标 "${savedMetric.name}" 已保存并显示在列表中！`)
}

async function refreshAllMetrics() {
  for (const metric of filteredMetrics.value) {
    await executeMetric(metric)
  }
}

function formatTime(timeStr?: string): string {
  if (!timeStr) return '-'
  try {
    return new Date(timeStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  } catch {
    return timeStr
  }
}

// 生命周期
onMounted(() => {
  loadMetrics()
})
</script>
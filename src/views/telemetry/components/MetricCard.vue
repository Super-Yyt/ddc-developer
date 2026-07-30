<template>
  <Card 
    class="group hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
    :class="{ 'ring-2 ring-primary/30': metric.is_active }"
  >
    <!-- 卡片头部 -->
    <CardHeader class="pb-3">
      <!-- 第一行：图标 + 标题 + 操作按钮 -->
      <div class="flex items-start justify-between mb-2">
        <div class="flex items-center gap-2 flex-1 min-w-0">
          <!-- 图标 -->
          <div 
            :class="[
              'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
              metric.is_active ? 'bg-primary/10' : 'bg-muted'
            ]"
          >
            <BarChart3 
              :class="['w-4 h-4', metric.is_active ? 'text-primary' : 'text-muted-foreground']" 
            />
          </div>
          
          <!-- 标题 -->
          <CardTitle class="text-sm font-semibold truncate">{{ metric.name || '未命名指标' }}</CardTitle>
        </div>

        <!-- 操作按钮 -->
        <div class="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" class="h-7 w-7" @click="$emit('edit', metric)" title="编辑">
            <Pencil class="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" class="h-7 w-7" @click="$emit('duplicate', metric)" title="复制">
            <Copy class="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" class="h-7 w-7 text-destructive hover:text-destructive" @click="$emit('delete', metric)" title="删除">
            <Trash2 class="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <!-- 描述 -->
      <p v-if="metric.description" class="text-xs text-muted-foreground line-clamp-1 ml-10">
        {{ metric.description }}
      </p>

      <!-- 标签行：状态 + 节点数 + 时间 -->
      <div class="flex items-center gap-1.5 flex-wrap ml-10 mt-2">
        <!-- 状态标签 -->
        <Badge :variant="metric.is_active ? 'default' : 'secondary'" class="text-[10px] px-2 py-0.5">
          <span :class="['w-1 h-1 rounded-full mr-1', metric.is_active ? 'bg-background animate-pulse' : 'bg-muted-foreground/30']"></span>
          {{ metric.is_active ? '运行中' : '已停用' }}
        </Badge>

        <!-- 节点数量标签 -->
        <Badge variant="outline" class="text-[10px] px-1.5 py-0.5 text-cyan-600 dark:text-cyan-400">
          <Box class="w-2.5 h-2.5 mr-0.5" />
          {{ nodeCount }} 节点
        </Badge>

        <!-- 连接数量标签 -->
        <Badge v-if="connectionCount > 0" variant="outline" class="text-[10px] px-1.5 py-0.5 text-yellow-600 dark:text-yellow-400">
          <LinkIcon class="w-2.5 h-2.5 mr-0.5" />
          {{ connectionCount }} 连接
        </Badge>

        <!-- 时间标签 -->
        <span class="text-[10px] text-muted-foreground ml-auto">
          {{ formatTime(metric.updated_at) }}
        </span>
      </div>
    </CardHeader>

    <!-- 图表预览区域 -->
    <CardContent class="flex-1 p-4 bg-muted/30 min-h-[200px] relative overflow-hidden">
      <!-- 加载状态 -->
      <div v-if="isExecuting" class="absolute inset-0 flex flex-col items-center justify-center bg-background/90 z-10 backdrop-blur-sm">
        <Loader2 class="w-8 h-8 animate-spin text-primary mb-2" />
        <span className="text-xs text-muted-foreground">执行中...</span>
      </div>

      <!-- 错误状态 -->
      <div v-else-if="executionResults?.error" class="flex flex-col items-center justify-center h-full text-destructive z-10 relative">
        <AlertCircle class="w-8 h-8 mb-2 opacity-60" />
        <span className="text-sm">执行失败</span>
        <Button variant="outline" size="sm" class="mt-2" @click="$emit('execute', metric)">
          重试
        </Button>
      </div>

      <!-- 无数据状态 -->
      <div v-else-if="!executionResults" class="flex flex-col items-center justify-center h-full text-muted-foreground z-10 relative">
        <BarChart3 class="w-12 h-12 mb-2 opacity-20" />
        <span className="text-sm">暂无数据</span>
        <Button variant="outline" size="sm" class="mt-2" @click="$emit('execute', metric)">
          执行查看
        </Button>
      </div>

      <!-- 图表展示 - 支持多个图表 -->
      <MetricChartViewer
        v-else
        :result="executionResults"
        :metric="metric"
        :height="170"
        :show-controls="false"
        class="relative z-10"
      />

      <!-- 快速操作覆盖层 -->
      <div 
        v-if="executionResults && !executionResults.error && !isExecuting"
        class="absolute bottom-3 right-3 flex gap-1.5 z-20"
      >
        <Button size="icon" class="h-8 w-8 shadow-lg" @click="$emit('execute', metric)" title="重新执行">
          <Play class="w-3.5 h-3.5" />
        </Button>
        <Button size="icon" class="h-8 w-8 shadow-lg" @click="$emit('view-detail', metric)" title="查看详情">
          <Eye class="w-3.5 h-3.5" />
        </Button>
      </div>
    </CardContent>

    <!-- 底部操作栏 -->
    <div class="border-t pt-3 pb-3 px-4">
      <div class="flex items-center justify-between w-full">
        <!-- 左侧：执行结果摘要 -->
        <div class="flex-1 min-w-0">
          <template v-if="executionResults && !executionResults.error">
            <div class="flex items-baseline gap-1.5">
              <span 
                v-if="typeof executionResults.value === 'number'"
                class="text-lg font-bold font-mono"
              >
                {{ executionResults.formatted || executionResults.value.toFixed(2) }}
              </span>
              
              <span 
                v-if="typeof executionResults.value === 'number' && executionResults.unit"
                className="text-xs text-muted-foreground"
              >
                {{ executionResults.unit }}
              </span>
              
              <span 
                v-else-if="Array.isArray(executionResults.chartData)"
                className="text-sm font-mono text-green-600 dark:text-green-400"
              >
                {{ executionResults.chartData.length }} 个数据点
              </span>
              
              <span 
                v-else
                className="text-xs text-muted-foreground"
              >
                数据已加载
              </span>
            </div>
            
            <!-- 多图表提示 -->
            <div v-if="executionResults.outputs && executionResults.outputs.length > 1" className="mt-0.5">
              <Badge variant="secondary" className="text-[9px]">
                📊 {{ executionResults.outputs.length }} 个图表
              </Badge>
            </div>
            
            <!-- 结果类型标签 -->
            <div v-else-if="executionResults.type" className="mt-0.5">
              <Badge variant="outline" className="text-[9px]">
                {{ executionResults.type === 'single' ? '单值' : 
                   executionResults.type === 'array' ? '数组' : 
                   executionResults.type }}
              </Badge>
            </div>
          </template>
          
          <div v-else className="text-xs text-muted-foreground">
            点击执行获取数据
          </div>
        </div>

        <!-- 右侧：激活开关 -->
        <button
          @click="$emit('toggle-active', metric)"
          :class="[
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            metric.is_active ? 'bg-primary' : 'bg-input'
          ]"
          role="switch"
          :aria-checked="metric.is_active"
        >
          <span 
            :class="[
              'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out',
              metric.is_active ? 'translate-x-5' : 'translate-x-0'
            ]"
          ></span>
        </button>
      </div>
    </div>
  </Card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, Copy, Trash2, Loader2, AlertCircle, Play, Eye, BarChart3, Box, LinkIcon } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { type VisualMetric } from '@/api/visualMetric'
import MetricChartViewer from './MetricChartViewer.vue'

const props = defineProps<{
  metric: VisualMetric
  executionResults?: any
  isExecuting?: boolean
}>()

defineEmits<{
  edit: [metric: VisualMetric]
  delete: [metric: VisualMetric]
  duplicate: [metric: VisualMetric]
  execute: [metric: VisualMetric]
  'view-detail': [metric: VisualMetric]
  'toggle-active': [metric: VisualMetric]
}>()

// 计算属性：节点和连接数量
const nodeCount = computed(() => {
  return props.metric.canvas_config?.nodes?.length || 0
})

const connectionCount = computed(() => {
  return props.metric.canvas_config?.connections?.length || 0
})

function formatTime(timeStr?: string): string {
  if (!timeStr) return ''
  try {
    const date = new Date(timeStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
    
    return date.toLocaleDateString('zh-CN')
  } catch {
    return ''
  }
}
</script>
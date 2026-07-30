<template>
  <Card 
    class="group hover:shadow-md transition-all duration-200"
    :class="{ 'ring-2 ring-primary/30': metric.is_active }"
  >
    <CardContent class="p-4">
      <div class="flex items-center gap-4">
        <!-- 左侧：图标和基本信息 -->
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <!-- 状态指示器 -->
          <div 
            :class="[
              'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
              metric.is_active ? 'bg-primary/10' : 'bg-muted'
            ]"
          >
            <BarChart3 
              :class="['w-5 h-5', metric.is_active ? 'text-primary' : 'text-muted-foreground']" 
            />
          </div>

          <!-- 名称和描述 -->
          <div class="min-w-0 flex-1">
            <h3 class="font-semibold truncate">{{ metric.name }}</h3>
            <p v-if="metric.description" className="text-sm text-muted-foreground truncate">{{ metric.description }}</p>
            
            <div className="flex items-center gap-2 mt-1.5">
              <!-- 状态标签 -->
              <Badge :variant="metric.is_active ? 'default' : 'secondary'" class="text-[10px] px-1.5 py-0">
                {{ metric.is_active ? '● 运行中' : '○ 已停用' }}
              </Badge>
              
              <!-- 节点数 -->
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                {{ metric.canvas_config?.nodes?.length || 0 }} 节点
              </Badge>
              
              <!-- 时间 -->
              <span className="text-[10px] text-muted-foreground">{{ formatTime(metric.updated_at) }}</span>
            </div>
          </div>
        </div>

        <!-- 中间：执行结果预览 -->
        <div className="w-48 h-16 bg-muted/50 rounded-lg overflow-hidden relative flex-shrink-0 border">
          <div v-if="isExecuting" className="absolute inset-0 flex items-center justify-center bg-background/90 z-10 backdrop-blur-sm">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>

          <MetricChartViewer
            v-if="executionResult && !executionResult.error && !isExecuting"
            :result="executionResult"
            :metric="metric"
            :height="64"
            :show-controls="false"
          />

          <div 
            v-else-if="executionResult?.error" 
            className="flex items-center justify-center h-full text-destructive text-xs px-2"
          >
            执行失败
          </div>

          <div 
            v-else 
            className="flex items-center justify-center h-full text-muted-foreground text-xs"
          >
            未执行
          </div>
        </div>

        <!-- 右侧：操作按钮 -->
        <div className="flex items-center gap-1 flex-shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="h-8 w-8" @click="$emit('execute', metric)" :disabled="isExecuting" title="执行">
            <Play className="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8" @click="$emit('view-detail', metric)" title="查看详情">
            <Eye className="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8" @click="$emit('edit', metric)" title="编辑">
            <Pencil className="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8" @click="$emit('duplicate', metric)" title="复制">
            <Copy className="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8" @click="$emit('toggle-active', metric)" :title="metric.is_active ? '停用' : '激活'">
            <Power className="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" @click="$emit('delete', metric)" title="删除">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { BarChart3, Loader2, Play, Eye, Pencil, Copy, Trash2, Power } from 'lucide-vue-next'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { type VisualMetric } from '@/api/visualMetric'
import MetricChartViewer from './MetricChartViewer.vue'

defineProps<{
  metric: VisualMetric
  executionResult?: any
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
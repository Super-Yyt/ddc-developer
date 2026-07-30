<template>
  <div class="w-full h-full flex flex-col" :style="{ height: height + 'px' }">
    <!-- 无数据 -->
    <div v-if="!result || result.error" class="flex items-center justify-center h-full text-muted-foreground text-sm">
      <span v-if="result?.error">❌ {{ result.error }}</span>
      <span v-else>暂无数据</span>
    </div>

    <!-- 多输出节点 - 显示多个图表 -->
    <div v-else-if="result.type === 'multi-output' && result.outputs" class="h-full p-2 space-y-2 overflow-auto">
      <div class="text-xs text-muted-foreground mb-2 px-1 font-medium">
        📊 {{ result.outputs.length }} 个图表
      </div>
      
      <div class="grid gap-3" :class="getGridClass(result.outputs.length)">
        <Card 
          v-for="(output, index) in result.outputs" 
          :key="output.id"
          class="overflow-hidden"
        >
          <CardContent class="p-2">
            <!-- 图表标题 -->
            <div class="text-[10px] font-medium text-muted-foreground mb-1 truncate">
              {{ getChartTitle(output.type) }}
            </div>
            
            <!-- 单个图表内容 -->
            <SingleChart 
              :result="output.result" 
              :chart-type="output.type"
              :height="getChartHeight(result.outputs.length)"
              :show-controls="false"
              :compact="true"
            />
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- 数字卡片类型 -->
    <div 
      v-else-if="result.type === 'single'" 
      class="flex flex-col items-center justify-center h-full p-4"
    >
      <div className="text-sm text-muted-foreground mb-1">{{ result.title || '指标值' }}</div>
      <div className="text-4xl font-bold font-mono">
        {{ result.formatted || (typeof result.value === 'number' ? result.value.toFixed(2) : result.value) }}
      </div>
      <div v-if="result.unit" className="text-lg text-muted-foreground mt-1">{{ result.unit }}</div>

      <!-- 小型进度条或指示器 -->
      <div v-if="showControls && result.chartData?.length > 0" class="w-full mt-3">
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary rounded-full transition-all duration-500"
            :style="{ width: Math.min(100, (result.value / maxValue) * 100) + '%' }"
          ></div>
        </div>
        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
          <span>0</span>
          <span>{{ Math.round(maxValue) }}</span>
        </div>
      </div>
    </div>

    <!-- 数组/图表类型 -->
    <div v-else-if="result.type === 'array' && result.chartData?.length > 0" class="flex flex-col h-full p-2">
      <div className="text-xs text-muted-foreground mb-2 px-1">{{ result.title || '数据趋势' }} ({{ result.count }} 个点)</div>
      
      <div class="flex-1 relative min-h-0">
        <svg :width="chartWidth" :height="chartHeight - 30" class="w-full h-full">
          <!-- 网格线 -->
          <defs>
            <pattern :id="'grid-' + uniqueId" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" stroke-width="0.5" opacity="0.2"/>
            </pattern>
          </defs>
          <rect :width="chartWidth" :height="chartHeight - 30" fill="url(#grid-{{ uniqueId }})" />

          <!-- Y轴刻度线 -->
          <line 
            v-for="i in 5" 
            :key="'y-' + i"
            :x1="paddingLeft" 
            :y1="paddingTop + ((chartHeight - 30 - paddingTop) / 5) * (i - 1)"
            :x2="chartWidth - paddingRight"
            :y2="paddingTop + ((chartHeight - 30 - paddingTop) / 5) * (i - 1)"
            stroke="currentColor"
            stroke-width="0.5"
            stroke-dasharray="4,4"
            opacity="0.3"
          />

          <!-- 折线图路径 -->
          <path
            :d="linePath"
            fill="none"
            stroke="hsl(var(--primary))"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- 填充区域 -->
          <path
            :d="areaPath"
            fill="url(#gradient-{{ uniqueId }})"
            opacity="0.3"
          />

          <defs>
            <linearGradient :id="'gradient-' + uniqueId" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style="stop-color:hsl(var(--primary));stop-opacity:0.5" />
              <stop offset="100%" style="stop-color:hsl(var(--primary));stop-opacity:0" />
            </linearGradient>
          </defs>

          <!-- 数据点 -->
          <circle
            v-for="(point, idx) in chartPoints"
            :key="'point-' + idx"
            :cx="point.x"
            :cy="point.y"
            r="3"
            :fill="idx === chartPoints.length - 1 ? 'hsl(142, 76%, 36%)' : 'hsl(var(--primary))'"
            :class="{ 'animate-pulse': idx === chartPoints.length - 1 }"
          />
        </svg>

        <!-- X轴标签（如果空间足够）-->
        <div v-if="showControls && result.chartData.length <= 10" class="flex justify-between px-2 mt-1 overflow-x-auto">
          <span 
            v-for="(item, idx) in result.chartData.slice(0, 10)" 
            :key="'label-' + idx"
            className="text-xs text-muted-foreground whitespace-nowrap"
          >
            {{ item.label }}
          </span>
        </div>
      </div>
    </div>

    <!-- 原始数据类型 -->
    <div v-else class="h-full p-3 overflow-auto">
      <div className="text-xs text-muted-foreground mb-2">原始数据</div>
      <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-full">{{ JSON.stringify(result, null, 2).slice(0, 500) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { VisualMetric } from '@/api/visualMetric'
import { Card, CardContent } from '@/components/ui/card'
import SingleChart from './SingleChart.vue'

const props = withDefaults(defineProps<{
  result?: any
  metric?: VisualMetric
  height?: number
  showControls?: boolean
}>(), {
  height: 200,
  showControls: true
})

const uniqueId = computed(() => props.metric?.id || Date.now().toString())

const chartWidth = ref(300)
const chartHeight = computed(() => props.height)

const paddingLeft = 10
const paddingRight = 10
const paddingTop = 10

// 根据输出数量决定网格布局
function getGridClass(count: number): string {
  if (count === 1) return 'grid-cols-1'
  if (count === 2) return 'grid-cols-1 md:grid-cols-2'
  if (count <= 4) return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2'
  return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
}

// 计算每个图表的高度
function getChartHeight(totalOutputs: number): number {
  const baseHeight = props.height || 200
  // 减去标题和间距的高度
  const availableHeight = baseHeight - 60
  
  if (totalOutputs === 1) return availableHeight
  if (totalOutputs === 2) return availableHeight / 2
  if (totalOutputs <= 4) return availableHeight / 2
  
  return Math.max(80, availableHeight / Math.ceil(totalOutputs / 2))
}

// 获取图表标题
function getChartTitle(blockType: string): string {
  const titleMap: Record<string, string> = {
    'digital_card': '📊 数字卡片',
    'digital_card_output': '📊 数字卡片',
    'line_chart': '📈 折线图',
    'line_chart_output': '📈 折线图',
    'bar_chart': '📊 柱状图',
    'bar_chart_output': '📊 柱状图',
    'pie_chart': '🥧 饼图',
    'pie_chart_output': '🥧 饼图',
    'gauge_chart': '⚡ 仪表盘',
    'gauge_chart_output': '⚡ 仪表盘',
    'table_output': '📋 数据表',
    'table_output_output': '📋 数据表'
  }
  
  return titleMap[blockType] || blockType.replace(/_/g, ' ')
}

// 计算最大值（用于单值显示）
const maxValue = computed(() => {
  if (!props.result?.chartData) return 100
  
  const values = props.result.chartData.map((d: any) => Number(d.value)).filter((v: number) => !isNaN(v))
  if (values.length === 0) return 100
  
  const max = Math.max(...values)
  return Math.ceil(max * 1.2)
})

// 计算最小值
const minValue = computed(() => {
  if (!props.result?.chartData) return 0
  
  const values = props.result.chartData.map((d: any) => Number(d.value)).filter((v: number) => !isNaN(v))
  if (values.length === 0) return 0
  
  const min = Math.min(...values)
  return Math.max(0, Math.floor(min * 0.8))
})

// 计算数据点坐标
const chartPoints = computed(() => {
  if (!props.result?.chartData || props.result.chartData.length === 0) return []
  
  const data = props.result.chartData
  const plotWidth = chartWidth.value - paddingLeft - paddingRight
  const plotHeight = chartHeight.value - 30 - paddingTop
  
  return data.map((item: any, index: number) => {
    const x = paddingLeft + (index / (data.length - 1 || 1)) * plotWidth
    const normalizedValue = (Number(item.value) - minValue.value) / (maxValue.value - minValue.value || 1)
    const y = paddingTop + plotHeight * (1 - normalizedValue)
    
    return { x, y, value: item.value }
  })
})

// 生成折线路径
const linePath = computed(() => {
  if (chartPoints.value.length === 0) return ''
  
  return chartPoints.value
    .map((p: { x: number; y: number }, i: number) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ')
})

// 生成填充区域路径
const areaPath = computed(() => {
  if (chartPoints.value.length === 0) return ''
  
  const firstX = chartPoints.value[0].x
  const lastX = chartPoints.value[chartPoints.value.length - 1].x
  const bottomY = chartHeight.value - 30
  
  return `M ${firstX} ${bottomY} ${linePath.value} L ${lastX} ${bottomY} Z`
})
</script>
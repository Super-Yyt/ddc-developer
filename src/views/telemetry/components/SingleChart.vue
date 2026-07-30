<template>
  <div class="w-full h-full flex flex-col" :style="{ height: height + 'px' }">
    <!-- 数字卡片类型 -->
    <div 
      v-if="result.type === 'single'" 
      class="flex flex-col items-center justify-center h-full"
      :class="{ 'p-2': !compact, 'p-1': compact }"
    >
      <div 
        class="font-bold font-mono text-primary"
        :class="{ 'text-2xl': !compact, 'text-lg': compact }"
      >
        {{ result.formatted || (typeof result.value === 'number' ? result.value.toFixed(2) : result.value) }}
      </div>
      <div v-if="result.unit" 
        class="text-muted-foreground mt-0.5"
        :class="{ 'text-sm': !compact, 'text-[10px]': compact }"
      >{{ result.unit }}</div>
    </div>

    <!-- 柱状图类型 -->
    <div v-else-if="isBarChart && result.chartData?.length > 0" class="flex-1 min-h-0 p-1">
      <div class="h-full flex items-end gap-[2px] px-1">
        <div
          v-for="(item, idx) in displayData"
          :key="'bar-' + idx"
          class="flex-1 bg-primary/70 hover:bg-primary transition-colors rounded-t relative group min-w-[3px]"
          :style="{ height: getBarHeight(item.value) + '%' }"
          :title="`${item.label}: ${item.value}`"
        >
          <!-- 数值提示（悬停显示）-->
          <div class="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-[9px] font-medium text-primary whitespace-nowrap pointer-events-none">
            {{ Number(item.value).toFixed(1) }}
          </div>
        </div>
      </div>
      
      <!-- X轴标签（紧凑模式不显示）-->
      <div v-if="!compact && showControls && displayData.length <= 12" class="flex justify-between mt-1 px-1">
        <span 
          v-for="(item, idx) in displayData.slice(0, 12)" 
          :key="'label-' + idx"
          class="text-[8px] text-muted-foreground truncate flex-1 text-center"
        >
          {{ item.label.replace('T', '') }}
        </span>
      </div>
    </div>

    <!-- 折线图类型 -->
    <div v-else-if="result.type === 'array' && result.chartData?.length > 0" class="flex-1 min-h-0">
      <svg :width="chartWidth" :height="effectiveHeight" class="w-full h-full">
        <!-- 网格线 -->
        <defs>
          <pattern :id="'grid-' + uniqueId" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" stroke-width="0.5" opacity="0.15"/>
          </pattern>
        </defs>
        <rect :width="chartWidth" :height="effectiveHeight" fill="url(#grid-{{ uniqueId }})" />

        <!-- 折线路径 -->
        <path
          :d="linePath"
          fill="none"
          stroke="hsl(var(--primary))"
          stroke-width="compact ? 1.5 : 2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- 填充区域 -->
        <path
          :d="areaPath"
          fill="url(#gradient-{{ uniqueId }})"
          opacity="0.25"
        />

        <defs>
          <linearGradient :id="'gradient-' + uniqueId" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:hsl(var(--primary));stop-opacity:0.6" />
            <stop offset="100%" style="stop-color:hsl(var(--primary));stop-opacity:0" />
          </linearGradient>
        </defs>

        <!-- 数据点 -->
        <circle
          v-for="(point, idx) in displayPoints"
          :key="'point-' + idx"
          :cx="point.x"
          :cy="point.y"
          :r="compact ? 2 : 3"
          :fill="idx === displayPoints.length - 1 ? 'hsl(142, 76%, 36%)' : 'hsl(var(--primary))'"
          :opacity="idx === displayPoints.length - 1 ? 1 : (compact ? 0.3 : 0.7)"
          :class="{ 'animate-pulse': idx === displayPoints.length - 1 }"
        />
      </svg>

      <!-- 数据点数量标签 -->
      <div v-if="!compact && showControls" class="text-[9px] text-muted-foreground text-center mt-1">
        {{ result.chartData.length }} 个数据点
      </div>
    </div>

    <!-- 无数据或错误 -->
    <div v-else class="h-full flex items-center justify-center text-muted-foreground text-xs">
      <span v-if="result?.error">❌ 错误</span>
      <span v-else>暂无数据</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  result?: any
  chartType?: string  // 🆕 图表类型：line_chart, bar_chart 等
  height?: number
  showControls?: boolean
  compact?: boolean
}>(), {
  height: 150,
  showControls: true,
  compact: false,
  chartType: 'line_chart'  // 默认折线图
})

const uniqueId = computed(() => `single-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`)

const chartWidth = ref(200)
const effectiveHeight = computed(() => props.height || 150)

// 判断是否为柱状图类型
const isBarChart = computed(() => {
  const type = props.chartType || ''
  return type.includes('bar') || type.includes('column')
})

// 显示的数据（根据紧凑模式降采样）
const displayData = computed(() => {
  if (!props.result?.chartData || props.result.chartData.length === 0) return []
  
  const data = props.result.chartData
  
  // 柱状图在数据点多时自动聚合
  if (isBarChart.value && data.length > 20) {
    const step = Math.ceil(data.length / 15)
    return data.filter((_: any, index: number) => index % step === 0)
  }
  
  // 折线图降采样
  if (!isBarChart.value && data.length > 20 && props.compact) {
    const step = Math.ceil(data.length / 15)
    return data.filter((_: any, index: number) => index % step === 0)
  }
  
  return data
})

// 计算柱状图高度百分比
function getBarHeight(value: any): number {
  const numValue = Number(value)
  if (isNaN(numValue)) return 0
  
  const max = maxValue.value
  const min = minValue.value
  const range = max - min || 1
  
  return Math.max(5, ((numValue - min) / range) * 100)
}

// 计算最大值
const maxValue = computed(() => {
  if (!props.result?.chartData) return 100
  
  const values = props.result.chartData.map((d: any) => Number(d.value)).filter((v: number) => !isNaN(v))
  if (values.length === 0) return 100
  
  const max = Math.max(...values)
  return Math.ceil(max * 1.15)
})

// 计算最小值
const minValue = computed(() => {
  if (!props.result?.chartData) return 0
  
  const values = props.result.chartData.map((d: any) => Number(d.value)).filter((v: number) => !isNaN(v))
  if (values.length === 0) return 0
  
  const min = Math.min(...values)
  return Math.max(0, Math.floor(min * 0.85))
})

// 计算折线图数据点坐标
const chartPoints = computed(() => {
  if (!props.result?.chartData || props.result.chartData.length === 0) return []
  
  const data = displayData.value
  const paddingValue = props.compact ? 8 : 10
  const plotWidth = chartWidth.value - paddingValue * 2
  const plotHeight = effectiveHeight.value - paddingValue * 2
  
  return data.map((item: any, index: number) => {
    const x = paddingValue + (index / (data.length - 1 || 1)) * plotWidth
    const normalizedValue = (Number(item.value) - minValue.value) / (maxValue.value - minValue.value || 1)
    const y = paddingValue + plotHeight * (1 - normalizedValue)
    
    return { x, y, value: item.value }
  })
})

// 根据紧凑模式决定显示哪些点
const displayPoints = computed(() => {
  // 如果已经通过 displayData 降采样，直接使用 chartPoints
  return chartPoints.value
})

// 生成折线路径
const linePath = computed(() => {
  if (displayPoints.value.length === 0) return ''
  
  return displayPoints.value
    .map((p: { x: number; y: number }, i: number) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ')
})

// 生成填充区域路径
const areaPath = computed(() => {
  if (displayPoints.value.length === 0) return ''
  
  const firstX = displayPoints.value[0].x
  const lastX = displayPoints.value[displayPoints.value.length - 1].x
  const bottomY = effectiveHeight.value - (props.compact ? 8 : 10)
  
  return `M ${firstX} ${bottomY} ${linePath.value} L ${lastX} ${bottomY} Z`
})
</script>
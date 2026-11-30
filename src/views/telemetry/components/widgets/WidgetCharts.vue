<template>
  <!-- 统计卡片：{label, value, unit?, sub?} 或数组 -->
  <div v-if="component === 'stat'" class="grid gap-3" :class="statGridClass">
    <div
      v-for="(item, i) in statItems"
      :key="i"
      class="rounded-lg border bg-card p-4"
    >
      <div class="text-xs text-muted-foreground truncate">{{ item.label ?? item.name ?? '—' }}</div>
      <div class="mt-1 text-2xl font-semibold tabular-nums">{{ formatValue(item.value) }}</div>
      <div v-if="item.sub" class="text-xs text-muted-foreground mt-1">{{ item.sub }}</div>
    </div>
  </div>

  <!-- 折线图 / 柱状图：[{label, value}] -->
  <div v-else-if="component === 'line'" class="w-full">
    <svg :viewBox="svgViewBox" class="w-full h-56" preserveAspectRatio="none">
      <template v-for="(p, i) in chartSeries" :key="i">
        <line
          v-if="i > 0"
          :x1="chartSeries[i - 1]!.x" :y1="chartSeries[i - 1]!.y"
          :x2="p.x" :y2="p.y"
          stroke="hsl(var(--primary))" stroke-width="2"
        />
        <circle :cx="p.x" :cy="p.y" r="3" fill="hsl(var(--primary))" />
      </template>
    </svg>
    <div class="flex justify-between text-xs text-muted-foreground mt-1">
      <span>{{ series[0]?.label }}</span>
      <span>{{ series[series.length - 1]?.label }}</span>
    </div>
  </div>

  <div v-else-if="component === 'bar'" class="w-full">
    <div class="flex items-end gap-2 h-56">
      <div
        v-for="(item, i) in series"
        :key="i"
        class="flex-1 flex flex-col items-center justify-end gap-1 h-full"
      >
        <div class="text-xs tabular-nums">{{ formatValue(item.value) }}</div>
        <div
          class="w-full rounded-t bg-primary/80"
          :style="{ height: barHeight(item.value) + '%' }"
        />
        <div class="text-xs text-muted-foreground truncate max-w-full" :title="String(item.label)">
          {{ item.label }}
        </div>
      </div>
    </div>
  </div>

  <!-- 饼图：[{label, value}] -->
  <div v-else-if="component === 'pie'" class="flex items-center gap-6">
    <svg viewBox="0 0 100 100" class="w-44 h-44 -rotate-90">
      <circle
        v-for="(seg, i) in pieSlices" :key="i"
        cx="50" cy="50" r="30" fill="none"
        :stroke="pieColors[i % pieColors.length]"
        stroke-width="16"
        :stroke-dasharray="seg.dash"
        :stroke-dashoffset="seg.offset"
      />
    </svg>
    <div class="space-y-1 text-sm">
      <div v-for="(seg, i) in pieSlices" :key="i" class="flex items-center gap-2">
        <span class="w-3 h-3 rounded-sm" :style="{ background: pieColors[i % pieColors.length] }" />
        <span>{{ seg.label }}：</span>
        <span class="tabular-nums">{{ formatValue(seg.value) }}</span>
      </div>
    </div>
  </div>

  <!-- 表格：[{...}] 任意列 -->
  <div v-else class="overflow-auto max-h-72 border rounded-lg">
    <table class="w-full text-sm">
      <thead class="bg-muted sticky top-0">
        <tr>
          <th v-for="col in tableColumns" :key="col" class="text-left px-3 py-2 font-medium">
            {{ col }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in tableRows" :key="i" class="border-t">
          <td v-for="col in tableColumns" :key="col" class="px-3 py-2 tabular-nums">
            {{ row[col] }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface SeriesItem {
  label?: string | number
  name?: string | number
  value?: unknown
  sub?: string
  [key: string]: unknown
}

const props = defineProps<{
  component: string
  result: unknown
}>()

const pieColors = [
  'hsl(var(--primary))', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6',
  '#ef4444', '#14b8a6', '#eab308',
]

function toArray(result: unknown): SeriesItem[] {
  if (Array.isArray(result)) return result as SeriesItem[]
  if (result && typeof result === 'object') return [result as SeriesItem]
  return []
}

const series = computed(() => toArray(props.result))

const statItems = computed(() => series.value.slice(0, 12))
const statGridClass = computed(() =>
  statItems.value.length <= 1 ? 'grid-cols-1'
    : statItems.value.length === 2 ? 'grid-cols-2'
    : 'grid-cols-2 md:grid-cols-3'
)

const chartSeries = computed(() => {
  const items = series.value.filter((s) => typeof s.value === 'number')
  if (items.length < 2) return []
  const values = items.map((s) => s.value as number)
  const max = Math.max(...values, 0)
  const min = Math.min(...values, 0)
  const span = max - min || 1
  return items.map((s, i) => ({
    x: (i / (items.length - 1)) * 100,
    y: 96 - (((s.value as number) - min) / span) * 88,
    label: s.label,
  }))
})

function barHeight(value: unknown): number {
  const nums = series.value.map((s) => (typeof s.value === 'number' ? s.value : 0))
  const max = Math.max(...nums, 1)
  const v = typeof value === 'number' ? value : 0
  return Math.max(2, Math.round((v / max) * 100))
}

const pieSlices = computed(() => {
  const items = series.value.filter((s) => typeof s.value === 'number')
  const total = items.reduce((acc, s) => acc + (s.value as number), 0)
  if (total <= 0) return []
  let acc = 0
  const circumference = 2 * Math.PI * 30
  return items.map((s) => {
    const frac = (s.value as number) / total
    const seg = {
      dash: `${frac * circumference} ${circumference - frac * circumference}`,
      offset: -acc * circumference,
      // 图例直接使用过滤后的项，避免 series 中夹杂非数值项时索引错位
      label: s.label,
      value: s.value,
    }
    acc += frac
    return seg
  })
})

const tableRows = computed(() =>
  toArray(props.result).filter((r) => r && typeof r === 'object').slice(0, 100)
)
const tableColumns = computed(() => {
  const cols = new Set<string>()
  for (const row of tableRows.value.slice(0, 20)) {
    Object.keys(row).forEach((k) => cols.add(k))
  }
  return Array.from(cols)
})

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'number') {
    return Number.isInteger(v) ? String(v) : v.toFixed(2)
  }
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

const svgViewBox = '0 0 100 100'
</script>

<template>
  <div class="rounded-xl border bg-card p-4">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-sm font-semibold">{{ widget.title }}</h3>
      <span v-if="elapsedMs !== null" class="text-xs text-muted-foreground tabular-nums">
        {{ elapsedMs }}ms
      </span>
    </div>

    <div v-if="error" class="text-sm text-destructive bg-destructive/10 rounded-md p-3 whitespace-pre-wrap">
      {{ error }}
    </div>
    <div v-else-if="loading" class="h-32 flex items-center justify-center text-muted-foreground text-sm">
      计算中…
    </div>
    <WidgetCharts v-else :component="widget.component" :result="result" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import type { TelemetryWidget } from '@/api/telemetryWidget'
import { fetchWidgetData } from '@/api/telemetryWidget'
import { runWidgetCode } from '../../utils/runWidgetCode'
import WidgetCharts from './WidgetCharts.vue'

const props = defineProps<{
  widget: TelemetryWidget
  software: string
  refreshKey?: number
}>()

const loading = ref(false)
const error = ref<string | null>(null)
const result = ref<unknown>(null)
const elapsedMs = ref<number | null>(null)

// 请求序号 + 卸载标志：避免并发 run 时旧结果覆盖新结果，以及组件卸载后继续写状态
let seq = 0
let destroyed = false

async function run() {
  if (destroyed) return
  const current = ++seq
  loading.value = true
  error.value = null
  const start = performance.now()
  try {
    const data = await fetchWidgetData(props.software, props.widget.data_config)
    if (destroyed || current !== seq) return
    const runResult = await runWidgetCode(props.widget.js_code, data)
    if (destroyed || current !== seq) return
    if (!runResult.ok) {
      error.value = runResult.error || '执行失败'
    } else {
      result.value = runResult.data
    }
  } catch (e: unknown) {
    if (destroyed || current !== seq) return
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    if (!destroyed && current === seq) {
      elapsedMs.value = Math.round(performance.now() - start)
      loading.value = false
    }
  }
}

onMounted(run)
watch(() => props.refreshKey, () => run())
onBeforeUnmount(() => { destroyed = true })
</script>

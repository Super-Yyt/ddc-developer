<template>
  <div class="max-w-6xl mx-auto p-6 space-y-6">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <Button variant="ghost" size="icon" @click="router.back()">
          <ArrowLeft class="w-5 h-5" />
        </Button>
        <h1 class="text-lg font-semibold">
          {{ widgetId ? '编辑卡片' : '新建卡片' }}
        </h1>
      </div>
      <Button @click="save" :disabled="saving || !softwareId">
        <Loader2 v-if="saving" class="w-4 h-4 mr-2 animate-spin" />
        保存
      </Button>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <!-- 左：配置与代码 -->
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-1">
            <label class="text-sm font-medium">标题</label>
            <Input v-model="form.title" placeholder="例如：FPS 卡顿率" />
          </div>
          <div class="space-y-1">
            <label class="text-sm font-medium">展示组件</label>
            <select v-model="form.component" class="w-full h-9 rounded-md border bg-background px-3 text-sm">
              <option value="stat">统计卡片</option>
              <option value="line">折线图</option>
              <option value="bar">柱状图</option>
              <option value="pie">饼图</option>
              <option value="table">表格</option>
            </select>
          </div>
          <div class="space-y-1">
            <label class="text-sm font-medium">数据来源</label>
            <select v-model="form.data_config.source" class="w-full h-9 rounded-md border bg-background px-3 text-sm">
              <option value="stats">统计汇总 (stats)</option>
              <option value="series">指标时间序列 (metrics-series)</option>
              <option value="data">原始数据列表 (data)</option>
            </select>
          </div>
          <div class="space-y-1">
            <label class="text-sm font-medium">来源参数 JSON（可选）</label>
            <Input v-model="paramsText" placeholder='{"days": 7}' />
          </div>
        </div>

        <div class="space-y-1">
          <div class="flex items-center justify-between">
            <label class="text-sm font-medium">数据处理代码（浏览器沙箱执行）</label>
            <Button variant="outline" size="sm" @click="preview" :disabled="previewing">
              <Loader2 v-if="previewing" class="w-4 h-4 mr-2 animate-spin" />
              <Play v-else class="w-4 h-4 mr-2" />
              运行预览
            </Button>
          </div>
          <textarea
            v-model="form.js_code"
            class="w-full h-96 font-mono text-xs rounded-md border bg-background p-3 leading-relaxed"
            spellcheck="false"
          />
          <p class="text-xs text-muted-foreground">
            必须定义 transform(data) 函数；在查看者浏览器的 Web Worker 中运行：无 DOM、读不到 localStorage，
            但与页面同源、仍可发起网络请求，因此卡片代码会被当作可信代码在所有成员浏览器中执行，请仅由 owner/admin 编写；超时 3 秒。
            返回纯数据，由上方选择的组件渲染。
          </p>
        </div>
      </div>

      <!-- 右：预览 -->
      <div class="space-y-2">
        <div class="flex items-center gap-2 text-sm font-medium">
          预览
          <span v-if="runError" class="text-destructive text-xs">
            <AlertTriangle class="w-3 h-3 inline mr-1" />执行出错
          </span>
        </div>
        <div v-if="runError" class="text-sm text-destructive bg-destructive/10 rounded-md p-3 whitespace-pre-wrap">
          {{ runError }}
        </div>
        <div v-else-if="!previewed" class="border rounded-xl p-8 text-center text-muted-foreground text-sm">
          点击「运行预览」查看效果
        </div>
        <WidgetRenderer
          v-else
          :widget="previewWidget"
          :software="softwareId"
          :refresh-key="refreshKey"
        />

        <div v-if="lastPayload" class="space-y-1">
          <div class="text-xs font-medium text-muted-foreground">传入 transform 的原始数据（前 2000 字符）</div>
          <pre class="text-xs bg-muted rounded-md p-3 overflow-auto max-h-48">{{ lastPayload }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Loader2, Play, AlertTriangle } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { widgetsApi, fetchWidgetData, type TelemetryWidget, type WidgetDataConfig, type WidgetComponent } from '@/api/telemetryWidget'
import { runWidgetCode } from './utils/runWidgetCode'
import WidgetRenderer from './components/widgets/WidgetRenderer.vue'

const route = useRoute()
const router = useRouter()
const widgetId = computed(() => (route.params.id as string) || '')
// 以 ref 持有软件 ID：编辑态若 URL 未带 ?software=，则从卡片自身的 software 字段回退
const softwareId = ref((route.query.software as string) || '')

const form = ref<{
  title: string
  component: WidgetComponent
  js_code: string
  data_config: WidgetDataConfig
}>({
  title: '',
  component: 'stat',
  js_code: '',
  data_config: { source: 'stats', params: {} },
})
const paramsText = ref('{}')

const saving = ref(false)
const previewing = ref(false)
const previewed = ref(false)
const runError = ref<string | null>(null)
const lastPayload = ref<string | null>(null)
const refreshKey = ref(0)

const previewWidget = computed<TelemetryWidget>(() => ({
  id: 'preview',
  software: softwareId.value,
  software_name: '',
  title: form.value.title || '未命名卡片',
  js_code: form.value.js_code,
  component: form.value.component as TelemetryWidget['component'],
  data_config: form.value.data_config,
  position: 0,
  is_active: true,
  created_at: '',
  updated_at: '',
}))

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
  if (!widgetId.value) return
  try {
    const resp = await widgetsApi.get(widgetId.value)
    const w = resp.data
    form.value = {
      title: w.title,
      component: w.component,
      js_code: w.js_code,
      data_config: w.data_config || { source: 'stats', params: {} },
    }
    paramsText.value = JSON.stringify(w.data_config?.params || {})
    if (!softwareId.value) softwareId.value = String(w.software)
  } catch (e) {
    runError.value = '加载卡片失败：' + getErrMsg(e)
  }
}

async function parseParams(): Promise<Record<string, unknown>> {
  try {
    const parsed = JSON.parse(paramsText.value || '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    throw new Error('参数必须是 JSON 对象')
  } catch (e) {
    throw new Error('来源参数 JSON 无效：' + String(e))
  }
}

async function preview() {
  runError.value = null
  previewing.value = true
  try {
    form.value.data_config.params = await parseParams()
    const data = await fetchWidgetData(softwareId.value, form.value.data_config)
    lastPayload.value = JSON.stringify(data, null, 2)?.slice(0, 2000)
    const run = await runWidgetCode(form.value.js_code, data)
    if (!run.ok) {
      runError.value = run.error || '执行失败'
    } else {
      previewed.value = true
      refreshKey.value++
    }
  } catch (e) {
    runError.value = getErrMsg(e)
  } finally {
    previewing.value = false
  }
}

async function save() {
  if (!form.value.title.trim()) {
    runError.value = '请填写卡片标题'
    return
  }
  saving.value = true
  try {
    form.value.data_config.params = await parseParams()
    if (widgetId.value) {
      await widgetsApi.update(widgetId.value, form.value)
    } else {
      await widgetsApi.create({ ...form.value, software: softwareId.value })
    }
    router.push({ name: 'telemetry-widgets', query: { software: softwareId.value } })
  } catch (e) {
    runError.value = '保存失败：' + getErrMsg(e)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  if (!widgetId.value) {
    form.value.js_code = DEFAULT_CODE
  }
  load()
})

const DEFAULT_CODE = [
  '/**',
  ' * 处理遥测数据并返回展示结果。',
  ' * data 为所选数据来源返回的原始数据，可在下方「运行预览」查看结构。',
  ' * 以下示例：从 stats 的 custom_metrics 中取第一个指标的值。',
  ' */',
  'function transform(data) {',
  '  const metric = data.custom_metrics && data.custom_metrics[0]',
  '  if (!metric) return { label: "无数据", value: null }',
  '  return {',
  '    label: metric.label,',
  '    value: metric.value,',
  '  }',
  '}',
].join('\n')
</script>
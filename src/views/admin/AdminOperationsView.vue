<template>
  <div class="space-y-6">
    <div><h1 class="text-3xl font-bold tracking-tight">平台运营</h1><p class="text-muted-foreground">跨模块运行指标、异常、内测和内容反馈</p></div>
    <div v-if="loading" class="flex justify-center py-20"><Loader2 class="h-8 w-8 animate-spin" /></div>
    <Card v-else-if="error"><CardContent class="flex flex-col items-center gap-3 py-10 text-center"><p class="text-sm text-destructive">{{ error }}</p><Button variant="outline" size="sm" @click="load">重试</Button></CardContent></Card>
    <template v-else>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"><Card v-for="item in cards" :key="item.label"><CardHeader class="pb-2"><CardTitle class="text-sm text-muted-foreground">{{ item.label }}</CardTitle></CardHeader><CardContent><p class="text-3xl font-bold">{{ item.value }}</p><p class="mt-1 text-xs text-muted-foreground">{{ item.note }}</p></CardContent></Card></div>
      <div class="grid gap-6 xl:grid-cols-2"><Card><CardHeader><CardTitle>紧急遥测问题</CardTitle><CardDescription>优先级为 critical 且未解决</CardDescription></CardHeader><CardContent><p v-if="!data.critical_issues.length" class="py-8 text-center text-muted-foreground">当前没有紧急问题</p><div v-for="issue in data.critical_issues" :key="issue.id" class="border-b py-3"><div class="flex justify-between"><p class="font-medium">{{ issue.title }}</p><Badge variant="destructive">{{ issue.count }} 次</Badge></div><p class="text-xs text-muted-foreground">{{ issue.software__name }} · {{ formatDate(issue.last_seen) }}</p></div></CardContent></Card><Card><CardHeader><CardTitle>最近公告</CardTitle></CardHeader><CardContent><div v-for="announcement in data.recent_announcements" :key="announcement.id" class="flex items-center justify-between border-b py-3"><div><p class="font-medium">{{ announcement.title }}</p><p class="text-xs text-muted-foreground">{{ announcement.software__name }}</p></div><Badge variant="outline">{{ announcement.status }}</Badge></div></CardContent></Card></div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { adminApi } from '@/api/admin'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-vue-next'
const loading = ref(true)
const error = ref('')
const data = ref<any>({ counts: {}, critical_issues: [], recent_announcements: [] })
const cards = computed(() => [
  { label: '公告', value: data.value.counts.announcements || 0, note: `${data.value.counts.published_announcements || 0} 条已发布` },
  { label: '遥测事件', value: data.value.counts.telemetry_events || 0, note: `${data.value.counts.telemetry_issues || 0} 个聚类问题` },
  { label: '紧急问题', value: data.value.counts.critical_issues || 0, note: '需要立即处理' },
  { label: '云配置', value: data.value.counts.configs || 0, note: '全平台配置项' },
  { label: 'OAuth2 App', value: data.value.counts.oauth_apps || 0, note: '第三方应用' },
  { label: '内测体系', value: data.value.counts.beta_channels || 0, note: `${data.value.counts.beta_invites || 0} 个邀请 · ${data.value.counts.beta_sessions || 0} 个会话` },
  { label: '商店反馈', value: data.value.counts.store_feedbacks || 0, note: '未关闭反馈' },
  { label: '游戏反馈', value: data.value.counts.game_issues || 0, note: `${data.value.counts.reviews_hidden || 0} 条隐藏评论` },
])
function formatDate(value: string) { return new Date(value).toLocaleString('zh-CN') }
function errorText(e: any, fallback = '操作失败'): string {
  const d = e?.response?.data
  if (d?.error) return String(d.error)
  if (d?.detail) return typeof d.detail === 'object' ? JSON.stringify(d.detail) : String(d.detail)
  if (d && typeof d === 'object') return JSON.stringify(d)
  if (typeof d === 'string' && d) return d
  return e?.message || fallback
}
async function load() {
  loading.value = true
  error.value = ''
  try { data.value = (await adminApi.operations()).data }
  catch (e: any) { error.value = errorText(e, '加载失败') }
  finally { loading.value = false }
}
onMounted(load)
</script>

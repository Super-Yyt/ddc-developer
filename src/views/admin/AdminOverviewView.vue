<template>
  <div class="space-y-6">
    <div><h1 class="text-3xl font-bold tracking-tight">管理概览</h1><p class="text-muted-foreground">平台运行状态、审核队列和最近活动</p></div>
    <div v-if="loading" class="flex justify-center py-20"><Loader2 class="h-8 w-8 animate-spin text-primary" /></div>
    <Card v-else-if="error"><CardContent class="flex flex-col items-center gap-3 py-10 text-center"><p class="text-sm text-destructive">{{ error }}</p><Button variant="outline" size="sm" @click="load">重试</Button></CardContent></Card>
    <template v-else>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card v-for="card in cards" :key="card.label"><CardHeader class="flex flex-row items-center justify-between pb-2"><CardTitle class="text-sm font-medium text-muted-foreground">{{ card.label }}</CardTitle><component :is="card.icon" class="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><p class="text-3xl font-bold">{{ card.value }}</p><p class="mt-1 text-xs text-muted-foreground">{{ card.note }}</p></CardContent></Card>
      </div>
      <div class="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>近 7 日趋势</CardTitle><CardDescription>新增用户与下载请求</CardDescription></CardHeader><CardContent><div class="space-y-3"><div v-for="(day, index) in data.daily_users" :key="day.date" class="grid grid-cols-[88px_1fr_70px] items-center gap-3 text-sm"><span>{{ day.date }}</span><div class="h-2 rounded bg-muted"><div class="h-2 rounded bg-primary" :style="{ width: `${barWidth(day.count, maxUsers)}%` }" /></div><span class="text-right">{{ day.count }} / {{ data.daily_downloads[index]?.count || 0 }}</span></div></div></CardContent></Card>
        <Card><CardHeader><CardTitle>审核队列</CardTitle><CardDescription>需要管理员处理的内容</CardDescription></CardHeader><CardContent class="space-y-4"><div><p class="mb-2 font-medium">Dynamic Store（{{ data.stats.store_pending }}）</p><p v-for="item in data.queue.store_apps" :key="item.id" class="border-b py-2 text-sm">{{ item.name }}</p></div><div><p class="mb-2 font-medium">OSGames（{{ data.stats.games_pending }}）</p><p v-for="item in data.queue.games" :key="item.id" class="border-b py-2 text-sm">{{ item.name }}</p></div><Button variant="outline" class="w-full" @click="$router.push('/admin-panel/content')">进入审核中心</Button></CardContent></Card>
      </div>
      <div class="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>最近用户</CardTitle></CardHeader><CardContent><div v-for="user in data.recent_users" :key="user.id" class="flex items-center justify-between border-b py-3"><div><p class="font-medium">{{ user.nickname || user.username }}</p><p class="text-xs text-muted-foreground">{{ user.email }}</p></div><Badge :variant="user.is_active ? 'default' : 'secondary'">{{ user.is_active ? '正常' : '禁用' }}</Badge></div></CardContent></Card>
        <Card><CardHeader><CardTitle>最近软件</CardTitle></CardHeader><CardContent><div v-for="software in data.recent_softwares" :key="software.id" class="flex items-center justify-between border-b py-3"><div><p class="font-medium">{{ software.name }}</p><p class="text-xs text-muted-foreground">{{ software.owner }} · {{ software.slug }}</p></div><Badge :variant="software.is_active ? 'default' : 'secondary'">{{ software.is_active ? '运行中' : '已停用' }}</Badge></div></CardContent></Card>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { adminApi } from '@/api/admin'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Boxes, Download, Gamepad2, Loader2, PackageCheck, Users, Workflow, Zap } from 'lucide-vue-next'

const loading = ref(true)
const error = ref('')
const data = ref<any>({ stats: {}, daily_users: [], daily_downloads: [], recent_users: [], recent_softwares: [], queue: { store_apps: [], games: [] } })
const cards = computed(() => [
  { label: '用户总数', value: data.value.stats.users || 0, note: `${data.value.stats.active_users || 0} 个活跃账号`, icon: Users },
  { label: '软件与版本', value: data.value.stats.softwares || 0, note: `${data.value.stats.versions || 0} 个版本`, icon: Boxes },
  { label: '累计下载', value: data.value.stats.downloads || 0, note: `${data.value.stats.beta_sessions || 0} 个内测会话`, icon: Download },
  { label: '商店应用', value: data.value.stats.store_apps || 0, note: `${data.value.stats.store_pending || 0} 个待审核`, icon: PackageCheck },
  { label: 'OSGames', value: data.value.stats.games || 0, note: `${data.value.stats.games_pending || 0} 个待审核`, icon: Gamepad2 },
  { label: 'OAuth2 App', value: data.value.stats.oauth_apps || 0, note: '第三方开发者应用', icon: Workflow },
  { label: '遥测事件', value: data.value.stats.telemetry_events || 0, note: `${data.value.stats.open_issues || 0} 个未解决问题`, icon: Zap },
  { label: '公告', value: data.value.stats.announcements || 0, note: `${data.value.stats.staff_users || 0} 名管理员`, icon: PackageCheck },
])
const maxUsers = computed(() => Math.max(1, ...data.value.daily_users.map((item: any) => item.count)))
function barWidth(value: number, max: number) { return Math.max(value ? 6 : 0, value / max * 100) }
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
  try { data.value = (await adminApi.overview()).data }
  catch (e: any) { error.value = errorText(e, '加载失败') }
  finally { loading.value = false }
}
onMounted(load)
</script>

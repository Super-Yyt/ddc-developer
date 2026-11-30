<template>
  <div class="space-y-6">
    <div><h1 class="text-3xl font-bold tracking-tight">软件管理</h1><p class="text-muted-foreground">查看全平台软件、版本、下载和异常状态</p></div>
    <Card><CardContent class="pt-6"><div class="flex gap-3"><Input v-model="search" placeholder="搜索软件、网址标识或所有者" @keyup.enter="load" /><Button @click="load"><Search class="mr-2 h-4 w-4" />搜索</Button></div></CardContent></Card>
    <div v-if="loading" class="flex justify-center py-20"><Loader2 class="h-8 w-8 animate-spin" /></div>
    <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Card v-for="software in softwares" :key="software.id"><CardHeader><div class="flex items-start justify-between"><div><CardTitle>{{ software.name }}</CardTitle><CardDescription>{{ software.slug }} · {{ software.owner }}</CardDescription></div><Badge :variant="software.is_active ? 'default' : 'secondary'">{{ software.is_active ? '启用' : '停用' }}</Badge></div></CardHeader><CardContent class="space-y-4"><div class="grid grid-cols-3 gap-2 text-center"><div class="rounded-md bg-muted p-2"><p class="font-bold">{{ software.version_count }}</p><p class="text-xs text-muted-foreground">版本</p></div><div class="rounded-md bg-muted p-2"><p class="font-bold">{{ software.download_count }}</p><p class="text-xs text-muted-foreground">下载</p></div><div class="rounded-md bg-muted p-2"><p class="font-bold">{{ software.issue_count }}</p><p class="text-xs text-muted-foreground">异常</p></div></div><p class="text-xs text-muted-foreground">平台：{{ software.platforms.join('、') || '未设置' }} · 创建于 {{ formatDate(software.created_at) }}</p><Button class="w-full" :variant="software.is_active ? 'destructive' : 'default'" :disabled="actingId === software.id" @click="toggle(software)">{{ software.is_active ? '停用软件服务' : '恢复软件服务' }}</Button></CardContent></Card></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminApi, type AdminSoftware } from '@/api/admin'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search } from 'lucide-vue-next'
const softwares = ref<AdminSoftware[]>([])
const search = ref('')
const loading = ref(false)
const actingId = ref<string | null>(null)
function errorText(e: any, fallback = '操作失败'): string {
  const d = e?.response?.data
  if (d?.error) return String(d.error)
  if (d?.detail) return typeof d.detail === 'object' ? JSON.stringify(d.detail) : String(d.detail)
  if (d && typeof d === 'object') return JSON.stringify(d)
  if (typeof d === 'string' && d) return d
  return e?.message || fallback
}
async function load() { loading.value = true; try { softwares.value = (await adminApi.softwares(search.value)).data } catch (e: any) { alert(errorText(e, '加载失败')) } finally { loading.value = false } }
async function toggle(item: AdminSoftware) { if (!confirm(`确定${item.is_active ? '停用' : '恢复'} ${item.name}？`)) return; actingId.value = item.id; try { await adminApi.updateSoftware(item.id, !item.is_active); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
function formatDate(value: string) { return new Date(value).toLocaleDateString('zh-CN') }
onMounted(load)
</script>

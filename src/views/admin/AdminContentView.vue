<template>
  <div class="space-y-6">
    <div><h1 class="text-3xl font-bold tracking-tight">内容审核</h1><p class="text-muted-foreground">统一审核应用商店应用与游戏商店游戏</p></div>
    <Card><CardContent class="pt-6"><div class="grid gap-3 md:grid-cols-[160px_160px_1fr_auto]"><select v-model="type" class="h-10 rounded-md border bg-background px-3 text-sm" @change="load"><option value="store">应用商店</option><option value="game">游戏商店</option></select><select v-model="state" class="h-10 rounded-md border bg-background px-3 text-sm" @change="load"><option value="all">全部状态</option><option value="pending">待审核</option><option value="published">已上架</option><option value="rejected">已拒绝</option><option :value="type === 'game' ? 'takedown' : 'removed'">已下架</option></select><Input v-model="search" placeholder="搜索名称或开发者" @keyup.enter="load" /><Button @click="load"><Search class="mr-2 h-4 w-4" />查询</Button></div></CardContent></Card>
    <Card><CardContent class="p-0"><div v-if="loading" class="flex justify-center py-16"><Loader2 class="h-7 w-7 animate-spin" /></div><div v-else class="overflow-x-auto"><table class="w-full text-sm"><thead class="border-b bg-muted/40 text-left"><tr><th class="p-4">内容</th><th class="p-4">状态</th><th class="p-4">数据</th><th class="p-4">徽章</th><th class="p-4 text-right">操作</th></tr></thead><tbody><tr v-for="item in items" :key="`${item.type}-${item.id}`" class="border-b"><td class="p-4"><p class="font-medium">{{ item.name }}</p><p class="text-xs text-muted-foreground">{{ item.owner }} · {{ item.slug }} · {{ formatDate(item.created_at) }}</p><p v-if="item.reason" class="mt-1 text-xs text-destructive">{{ item.reason }}</p></td><td class="p-4"><Badge :variant="item.status === 'published' ? 'default' : item.status === 'pending' ? 'outline' : 'secondary'">{{ statusName(item.status) }}</Badge></td><td class="p-4 text-muted-foreground">下载 {{ item.downloads }} · 浏览 {{ item.views }}</td><td class="p-4"><span class="text-xs">{{ item.badges.join('、') || '无' }}</span></td><td class="p-4 text-right"><Button v-if="item.status === 'pending'" size="sm" :disabled="actingId === `${item.type}-${item.id}`" @click="moderate(item, 'approve')">通过</Button><Button v-if="item.status === 'pending'" size="sm" variant="destructive" class="ml-2" :disabled="actingId === `${item.type}-${item.id}`" @click="moderate(item, 'reject')">拒绝</Button><Button v-if="item.status === 'published'" size="sm" variant="destructive" :disabled="actingId === `${item.type}-${item.id}`" @click="moderate(item, 'takedown')">下架</Button><Button size="sm" variant="outline" class="ml-2" :disabled="actingId === `${item.type}-${item.id}`" @click="badges(item)">徽章</Button></td></tr></tbody></table></div></CardContent></Card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { adminApi, type AdminContent } from '@/api/admin'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search } from 'lucide-vue-next'
const items = ref<AdminContent[]>([])
const type = ref('store')
const state = ref('pending')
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
// 切换内容类型时同步"已下架"的状态值：store 用 removed，game 用 takedown（flush: 'sync' 保证在 @change="load" 读取 state 之前完成映射）
watch(type, next => { if (state.value === 'removed' || state.value === 'takedown') state.value = next === 'game' ? 'takedown' : 'removed' }, { flush: 'sync' })
async function load() { loading.value = true; try { items.value = (await adminApi.content({ type: type.value, state: state.value || 'all', search: search.value })).data } catch (e: any) { alert(errorText(e, '加载失败')) } finally { loading.value = false } }
async function moderate(item: AdminContent, action: string) { let reason = ''; if (action !== 'approve') { reason = prompt(action === 'reject' ? '请输入拒绝理由' : '请输入下架理由') || ''; if (!reason) return } actingId.value = `${item.type}-${item.id}`; try { await adminApi.moderate(item.type, item.id, { action, reason }); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
async function badges(item: AdminContent) { const value = prompt('请输入徽章，多个使用英文逗号分隔', item.badges.join(',')); if (value === null) return; actingId.value = `${item.type}-${item.id}`; try { await adminApi.moderate(item.type, item.id, { action: 'badges', badges: value.split(',').map(v => v.trim()).filter(Boolean) }); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
function statusName(value: string) { return ({ pending: '待审核', published: '已上架', rejected: '已拒绝', removed: '已下架', takedown: '已下架', draft: '草稿' } as Record<string, string>)[value] || value }
function formatDate(value: string) { return new Date(value).toLocaleDateString('zh-CN') }
onMounted(load)
</script>

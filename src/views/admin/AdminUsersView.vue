<template>
  <div class="space-y-6">
    <div><h1 class="text-3xl font-bold tracking-tight">用户管理</h1><p class="text-muted-foreground">管理平台账号、启用状态和管理员权限</p></div>
    <Card><CardContent class="pt-6"><div class="flex flex-col gap-3 sm:flex-row"><Input v-model="search" placeholder="搜索用户名、邮箱或昵称" @keyup.enter="load" /><select v-model="state" class="h-10 rounded-md border bg-background px-3 text-sm" @change="load"><option value="all">全部用户</option><option value="active">正常</option><option value="disabled">已禁用</option><option value="staff">管理员</option></select><Button @click="load"><Search class="mr-2 h-4 w-4" />搜索</Button></div></CardContent></Card>
    <Card><CardContent class="p-0"><div v-if="loading" class="flex justify-center py-16"><Loader2 class="h-7 w-7 animate-spin" /></div><div v-else class="overflow-x-auto"><table class="w-full text-sm"><thead class="border-b bg-muted/40 text-left"><tr><th class="p-4">用户</th><th class="p-4">状态</th><th class="p-4">内容</th><th class="p-4">最近登录</th><th class="p-4 text-right">操作</th></tr></thead><tbody><tr v-for="user in users" :key="user.id" class="border-b"><td class="p-4"><div class="flex items-center gap-3"><div class="flex h-9 w-9 items-center justify-center rounded-full bg-muted"><User class="h-4 w-4" /></div><div><p class="font-medium">{{ user.nickname || user.username }}</p><p class="text-xs text-muted-foreground">{{ user.email }} · #{{ user.id }}</p></div></div></td><td class="p-4"><div class="flex gap-1"><Badge :variant="user.is_active ? 'default' : 'destructive'">{{ user.is_active ? '正常' : '禁用' }}</Badge><Badge v-if="user.is_staff" variant="outline">管理员</Badge><Badge v-if="user.is_superuser" variant="outline">超级管理员</Badge></div></td><td class="p-4 text-muted-foreground">软件 {{ user.software_count }} · 应用 {{ user.store_app_count }} · 游戏 {{ user.game_count }}</td><td class="p-4 text-muted-foreground">{{ formatDate(user.last_login) }}</td><td class="p-4 text-right"><Button size="sm" :variant="user.is_active ? 'destructive' : 'default'" :disabled="actingId === user.id" @click="toggleActive(user)">{{ user.is_active ? '禁用' : '启用' }}</Button><Button v-if="authStore.user?.is_superuser" size="sm" variant="outline" class="ml-2" :disabled="actingId === user.id" @click="toggleStaff(user)">{{ user.is_staff ? '撤销管理员' : '设为管理员' }}</Button></td></tr></tbody></table></div></CardContent></Card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminApi, type AdminUser } from '@/api/admin'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search, User } from 'lucide-vue-next'

const authStore = useAuthStore()
const users = ref<AdminUser[]>([])
const loading = ref(false)
const actingId = ref<number | null>(null)
const search = ref('')
const state = ref('all')
function errorText(e: any, fallback = '操作失败'): string {
  const d = e?.response?.data
  if (d?.error) return String(d.error)
  if (d?.detail) return typeof d.detail === 'object' ? JSON.stringify(d.detail) : String(d.detail)
  if (d && typeof d === 'object') return JSON.stringify(d)
  if (typeof d === 'string' && d) return d
  return e?.message || fallback
}
async function load() { loading.value = true; try { users.value = (await adminApi.users({ search: search.value, state: state.value })).data } catch (e: any) { alert(errorText(e, '加载失败')) } finally { loading.value = false } }
async function toggleActive(user: AdminUser) { if (!confirm(`确定${user.is_active ? '禁用' : '启用'} ${user.username}？`)) return; actingId.value = user.id; try { await adminApi.updateUser(user.id, { is_active: !user.is_active }); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
async function toggleStaff(user: AdminUser) {
  if (user.id === authStore.user?.id) { alert('不能撤销自己的管理员权限'); return }
  if (!confirm(`确定${user.is_staff ? '撤销' : '授予'} ${user.username} 的管理员权限？`)) return
  actingId.value = user.id
  try { await adminApi.updateUser(user.id, { is_staff: !user.is_staff }); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null }
}
function formatDate(value: string | null) { return value ? new Date(value).toLocaleString('zh-CN') : '从未登录' }
onMounted(load)
</script>

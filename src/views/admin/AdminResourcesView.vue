<template>
  <div class="space-y-6">
    <div class="flex items-start justify-between gap-4"><div><h1 class="text-3xl font-bold tracking-tight">{{ current.label }}</h1><p class="text-muted-foreground">{{ current.description }}</p></div><Button v-if="Object.keys(data.create_fields || {}).length" @click="createOpen = true"><Plus class="mr-2 h-4 w-4" />{{ t('common.add') }}</Button></div>
    <Card><CardContent class="pt-6"><div class="flex gap-3"><Input v-model="search" :placeholder="t('admin.resources.searchPlaceholder')" @keyup.enter="load" /><Button @click="load"><Search class="mr-2 h-4 w-4" />{{ t('common.search') }}</Button></div></CardContent></Card>
    <Card><CardContent class="p-0"><div v-if="loading" class="flex justify-center py-16"><Loader2 class="h-7 w-7 animate-spin" /></div><div v-else class="overflow-x-auto"><table class="w-full text-sm"><thead class="border-b bg-muted/40 text-left"><tr><th v-for="field in visibleFields" :key="field" class="whitespace-nowrap p-3">{{ data.labels[field] }}</th><th v-for="field in extraFields" :key="field" class="whitespace-nowrap p-3">{{ extraLabel(field) }}</th><th v-if="hasActions" class="p-3 text-right">{{ t('common.actions') }}</th></tr></thead><tbody><tr v-for="row in data.rows" :key="row[primaryKey]" class="border-b"><td v-for="field in visibleFields" :key="field" class="max-w-[260px] p-3"><template v-if="data.editable[field] === 'boolean'"><Badge :variant="row[field] ? 'default' : 'secondary'">{{ row[field] ? t('common.yes') : t('common.no') }}</Badge></template><template v-else><span class="line-clamp-2 break-all">{{ formatValue(row[field]) }}</span></template></td><td v-for="field in extraFields" :key="field" class="max-w-[220px] p-3 text-muted-foreground">{{ formatValue(row[field]) }}</td><td v-if="hasActions" class="whitespace-nowrap p-3 text-right"><template v-for="(kind, field) in data.editable" :key="field"><Button v-if="kind === 'boolean'" size="sm" variant="outline" class="ml-1" :disabled="actingId === String(row[primaryKey])" @click="update(row, field, !row[field])">{{ t(row[field] ? 'admin.resources.disableField' : 'admin.resources.enableField', { field: data.labels[field] }) }}</Button><Button v-else-if="kind === 'revoke'" size="sm" variant="destructive" class="ml-1" :disabled="!!row[field] || actingId === String(row[primaryKey])" @click="update(row, field, true)">{{ t('admin.resources.revokeSession') }}</Button><Button v-else size="sm" variant="outline" class="ml-1" :disabled="actingId === String(row[primaryKey])" @click="editValue(row, field, kind)">{{ t('admin.resources.editField', { field: data.labels[field] }) }}</Button></template><Button v-if="data.deletable" size="sm" variant="destructive" class="ml-1" :disabled="actingId === String(row[primaryKey])" @click="remove(row)">{{ t('common.delete') }}</Button></td></tr></tbody></table><p v-if="!data.rows.length" class="py-16 text-center text-muted-foreground">{{ t('common.noRecords') }}</p></div></CardContent></Card>
    <Dialog :open="createOpen" @update:open="createOpen = $event"><DialogContent class="sm:max-w-[520px]"><DialogHeader><DialogTitle>{{ t('admin.resources.addTitle', { resource: current.label }) }}</DialogTitle><DialogDescription>{{ t('admin.resources.addDescription') }}</DialogDescription></DialogHeader><div class="space-y-4 py-2"><div v-for="(kind, field) in data.create_fields" :key="field" class="space-y-2"><Label>{{ data.labels[field] || field }}{{ data.required.includes(field) ? ' *' : '' }}</Label><label v-if="kind === 'boolean'" class="flex items-center gap-2 text-sm"><input v-model="createForm[field]" type="checkbox" class="h-4 w-4" />{{ t('common.enabled') }}</label><Input v-else v-model="createForm[field]" :type="kind === 'integer' ? 'number' : 'text'" /></div></div><DialogFooter><Button variant="outline" @click="createOpen = false">{{ t('common.cancel') }}</Button><Button :disabled="creating" @click="createRecord"><Loader2 v-if="creating" class="mr-2 h-4 w-4 animate-spin" />{{ t('common.create') }}</Button></DialogFooter></DialogContent></Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Loader2, Plus, Search } from 'lucide-vue-next'

const route = useRoute()
const { t, locale } = useI18n()
const search = ref('')
const loading = ref(false)
const actingId = ref<string | null>(null)
// 请求序号：快速切换资源时丢弃过期响应，避免旧数据覆盖新资源
let seq = 0
const createOpen = ref(false)
const creating = ref(false)
const createForm = ref<Record<string, any>>({})
const data = ref<any>({ labels: {}, fields: [], editable: {}, create_fields: {}, required: [], choices: {}, rows: [], deletable: false })
const resourceKeys: Record<string, { label: string; description: string }> = {
  channels: { label: 'channels', description: 'channels' }, versions: { label: 'versions', description: 'versions' }, storages: { label: 'storages', description: 'storages' },
  'beta-invites': { label: 'betaInvites', description: 'betaInvites' }, 'beta-sessions': { label: 'betaSessions', description: 'betaSessions' },
  'store-categories': { label: 'storeCategories', description: 'storeCategories' }, 'game-categories': { label: 'gameCategories', description: 'gameCategories' },
  'store-reviews': { label: 'storeReviews', description: 'storeReviews' }, 'game-reviews': { label: 'gameReviews', description: 'gameReviews' },
  'store-feedbacks': { label: 'storeFeedbacks', description: 'storeFeedbacks' }, 'game-issues': { label: 'gameIssues', description: 'gameIssues' },
  'telemetry-issues': { label: 'telemetryIssues', description: 'telemetryIssues' }, announcements: { label: 'announcements', description: 'announcements' },
  'oauth-apps': { label: 'oauthApps', description: 'oauthApps' }, configs: { label: 'configs', description: 'configs' },
}
const resource = computed(() => String(route.params.resource))
const current = computed(() => {
  const keys = resourceKeys[resource.value]
  return keys ? { label: t(`admin.navigation.${keys.label}`), description: t(`admin.resources.descriptions.${keys.description}`) } : { label: resource.value, description: t('admin.resources.fallbackDescription') }
})
const primaryKey = computed(() => data.value.fields[0] || 'id')
const visibleFields = computed(() => data.value.fields.slice(0, 7))
const extraFields = computed(() => { const known = new Set(data.value.fields); return data.value.rows.length ? Object.keys(data.value.rows[0]).filter(field => !known.has(field)).slice(0, 3) : [] })
const hasActions = computed(() => Object.keys(data.value.editable).length > 0 || data.value.deletable)
function errorText(e: any, fallback = t('common.operationFailed')): string {
  const d = e?.response?.data
  if (d?.error) return String(d.error)
  if (d?.detail) return typeof d.detail === 'object' ? JSON.stringify(d.detail) : String(d.detail)
  if (d && typeof d === 'object') return JSON.stringify(d)
  if (typeof d === 'string' && d) return d
  return e?.message || fallback
}
async function load() {
  const my = ++seq
  loading.value = true
  try {
    const res = (await adminApi.resources(resource.value, search.value)).data
    if (my !== seq) return
    data.value = res
    const form: Record<string, any> = {}
    for (const [field, kind] of Object.entries(data.value.create_fields || {})) form[field] = kind === 'boolean' ? true : kind === 'integer' ? 0 : ''
    createForm.value = form
  } catch (error: any) { if (my === seq) alert(errorText(error, t('common.loadFailed'))) }
  finally { if (my === seq) loading.value = false }
}
async function createRecord() { creating.value = true; try { await adminApi.createResource(resource.value, createForm.value); createOpen.value = false; await load() } catch (error: any) { alert(errorText(error, t('common.createFailed'))) } finally { creating.value = false } }
async function update(row: any, field: string | number, value: unknown) { const fieldName = String(field); const id = String(row[primaryKey.value]); actingId.value = id; try { await adminApi.updateResource(resource.value, id, { [fieldName]: value }); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
async function editValue(row: any, field: string | number, kind: string | number) { const fieldName = String(field); const choices = data.value.choices[fieldName] || []; const hint = choices.length ? t('admin.resources.choiceHint', { choices: choices.join(', ') }) : kind === 'integer' ? t('admin.resources.integerHint') : ''; const value = prompt(t('admin.resources.editPrompt', { field: data.value.labels[fieldName], hint }), String(row[fieldName] ?? '')); if (value === null) return; await update(row, fieldName, value) }
async function remove(row: any) { const id = String(row[primaryKey.value]); if (!confirm(t('admin.resources.deleteConfirm'))) return; actingId.value = id; try { await adminApi.deleteResource(resource.value, id); await load() } catch (e: any) { alert(errorText(e)) } finally { actingId.value = null } }
function formatValue(value: any) { if (value === null || value === '') return '-'; if (typeof value === 'boolean') return value ? t('common.yes') : t('common.no'); if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value).toLocaleString(locale.value); return String(value) }
function extraLabel(field: string) { const keys = ({ software: 'software', channel: 'channel', owner: 'owner', target: 'target', user: 'user', users: 'users', count: 'count', has_credentials: 'hasCredentials' } as Record<string, string>); return keys[field] ? t(`admin.resources.extra.${keys[field]}`) : field }
watch(resource, () => { search.value = ''; load() })
onMounted(load)
</script>

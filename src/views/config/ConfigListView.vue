<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">动态云配置</h1>
        <p class="text-muted-foreground">无需重启应用，实时下发配置参数。</p>
      </div>
      <div class="flex items-center gap-2">
        <Button v-if="canEdit" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" />
          新增配置项
        </Button>
      </div>
    </div>

    <!-- 过滤器 -->
    <Card>
      <CardContent class="pt-6">
        <div class="flex flex-wrap items-center gap-4">
          <div class="space-y-2">
            <Label>所属软件</Label>
            <Select v-model="filters.software">
              <SelectTrigger class="w-[200px]">
                <SelectValue placeholder="选择软件" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="sw in softwares" :key="sw.id" :value="sw.id">
                  {{ sw.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" class="mt-8" @click="loadData">
            <RefreshCcw class="mr-2 h-4 w-4" :class="{ 'animate-spin': loading }" />
            刷新
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- 配置列表 -->
    <Card>
      <CardContent class="p-0">
        <div class="relative overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="text-xs uppercase bg-muted/50 border-b">
              <tr>
                <th class="px-6 py-3 font-medium">配置键 (Key)</th>
                <th class="px-6 py-3 font-medium">当前值</th>
                <th class="px-6 py-3 font-medium">描述</th>
                <th class="px-6 py-3 font-medium">状态</th>
                <th class="px-6 py-3 font-medium">最后更新</th>
                <th class="px-6 py-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              <tr v-if="loading" class="bg-background">
                <td colspan="6" class="px-6 py-12 text-center text-muted-foreground">加载中...</td>
              </tr>
              <tr v-else-if="loadError" class="bg-background">
                <td colspan="6" class="px-6 py-12 text-center text-destructive">
                  {{ loadError }}
                  <Button variant="outline" size="sm" class="ml-3" @click="loadData">重试</Button>
                </td>
              </tr>
              <tr v-else-if="items.length === 0" class="bg-background">
                <td colspan="6" class="px-6 py-12 text-center text-muted-foreground">暂无配置项，请先选择软件或新增配置。</td>
              </tr>
              <tr v-for="item in items" :key="item.id" class="bg-background hover:bg-muted/50 transition-colors">
                <td class="px-6 py-4 font-mono font-bold">{{ item.key }}</td>
                <td class="px-6 py-4">
                  <code class="bg-muted px-1.5 py-0.5 rounded text-xs">{{ formatValue(item.value) }}</code>
                </td>
                <td class="px-6 py-4 text-muted-foreground">{{ item.description || '-' }}</td>
                <td class="px-6 py-4">
                  <Badge :variant="item.is_active ? 'default' : 'secondary'">
                    {{ item.is_active ? '已启用' : '已禁用' }}
                  </Badge>
                </td>
                <td class="px-6 py-4 text-xs text-muted-foreground">{{ formatDate(item.updated_at) }}</td>
                <td class="px-6 py-4 text-right">
                  <div v-if="canEdit" class="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" @click="openEdit(item)">编辑</Button>
                    <Button variant="ghost" size="sm" class="text-destructive" @click="handleDelete(item.id)">删除</Button>
                  </div>
                  <span v-else class="text-muted-foreground italic text-xs">无权限</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- 编辑对话框 -->
    <Dialog :open="showDialog" @update:open="showDialog = false">
      <DialogContent class="max-w-md">
        <DialogHeader>
          <DialogTitle>{{ editingItem ? '编辑配置' : '新增配置' }}</DialogTitle>
          <DialogDescription>配置变更将通过 WebSocket 实时推送至在线客户端。</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="space-y-2">
            <Label>配置键 (Key)</Label>
            <Input v-model="form.key" placeholder="例如: server_url, enable_feature_x" :disabled="!!editingItem" />
          </div>
          <div class="space-y-2">
            <Label>配置值（JSON 格式）</Label>
            <textarea 
              v-model="form.valueStr" 
              class="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder='例如: "https://api.com" 或 {"enabled": true}'
            ></textarea>
            <p v-if="jsonError" class="text-xs text-destructive">{{ jsonError }}</p>
          </div>
          <div class="space-y-2">
            <Label>描述</Label>
            <Input v-model="form.description" placeholder="该配置的作用..." />
          </div>
          <div class="flex items-center gap-2">
            <Checkbox id="is_active" :checked="form.is_active" @update:checked="form.is_active = $event" />
            <Label for="is_active">立即启用</Label>
          </div>
          <p v-if="saveError" class="text-xs text-destructive whitespace-pre-wrap break-all">{{ saveError }}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showDialog = false">取消</Button>
          <Button :disabled="!!jsonError || submitting" @click="handleSave">
            <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
            保存并推送
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { dyConfigApi, type ConfigItem } from '@/api/dyconfig'
import { softwareApi } from '@/api/distribute'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Plus, RefreshCcw, Loader2 } from 'lucide-vue-next'

const loading = ref(false)
const items = ref<ConfigItem[]>([])
const softwares = ref<any[]>([])
const filters = ref({ software: '' })

const canEdit = computed(() => {
  if (!filters.value.software) return false
  const sw = softwares.value.find(s => String(s.id) === String(filters.value.software))
  if (!sw) return false
  return ['owner', 'admin', 'developer'].includes(sw.role)
})

const showDialog = ref(false)
const editingItem = ref<ConfigItem | null>(null)
const jsonError = ref('')
const saveError = ref('')
const loadError = ref('')
const submitting = ref(false)
const form = ref({
  key: '',
  valueStr: '',
  description: '',
  is_active: true
})

async function loadSoftwares() {
  try {
    const res = await softwareApi.list()
    softwares.value = res.data
    if (softwares.value.length > 0 && !filters.value.software) {
      filters.value.software = softwares.value[0].id
    }
  } catch (e: any) {
    alert('加载软件列表失败: ' + errMsg(e, '未知错误'))
  }
}

async function loadData() {
  if (!filters.value.software) return
  loading.value = true
  loadError.value = ''
  try {
    const res = await dyConfigApi.list({ software: filters.value.software })
    items.value = res.data
  } catch (e: any) {
    items.value = []
    loadError.value = '加载配置失败: ' + errMsg(e, '未知错误')
  } finally {
    loading.value = false
  }
}

function formatValue(val: any) {
  return JSON.stringify(val)
}

function formatDate(d: string) {
  return new Date(d).toLocaleString()
}

function openCreate() {
  editingItem.value = null
  saveError.value = ''
  form.value = { key: '', valueStr: '', description: '', is_active: true }
  showDialog.value = true
}

function openEdit(item: ConfigItem) {
  editingItem.value = item
  saveError.value = ''
  form.value = {
    key: item.key,
    valueStr: JSON.stringify(item.value, null, 2),
    description: item.description,
    is_active: item.is_active
  }
  showDialog.value = true
}

async function handleSave() {
  // JSON 解析错误只写 jsonError（由 valueStr watcher 清空）；API 错误写 saveError，二者分离
  let value: unknown
  try {
    value = JSON.parse(form.value.valueStr)
  } catch (e) {
    jsonError.value = '无效的 JSON 格式'
    return
  }
  saveError.value = ''
  submitting.value = true
  try {
    const payload = {
      software: filters.value.software,
      key: form.value.key,
      value: value,
      description: form.value.description,
      is_active: form.value.is_active
    }
    
    if (editingItem.value) {
      await dyConfigApi.update(editingItem.value.id, payload)
    } else {
      await dyConfigApi.create(payload)
    }
    showDialog.value = false
    loadData()
  } catch (e: any) {
    saveError.value = '保存失败: ' + errMsg(e, '未知错误')
  } finally {
    submitting.value = false
  }
}

async function handleDelete(id: number) {
  if (!confirm('确定删除吗？')) return
  try {
    await dyConfigApi.delete(id)
  } catch (e: any) {
    alert('删除失败: ' + errMsg(e, '未知错误'))
    return
  }
  loadData()
}

// 统一错误文案：error || detail || (对象则 JSON.stringify) || e.message
function errMsg(e: any, fallback: string) {
  const d = e.response?.data
  if (typeof d === 'string' && d) return d
  if (d && typeof d === 'object') {
    const msg = d.error || d.detail
    if (msg) return typeof msg === 'string' ? msg : JSON.stringify(msg)
    return JSON.stringify(d)
  }
  return e.message || fallback
}

watch(() => form.value.valueStr, (val) => {
  try {
    JSON.parse(val)
    jsonError.value = ''
  } catch (e) {
    jsonError.value = '无效的 JSON 格式'
  }
})

watch(() => filters.value.software, () => {
  loadData()
})

onMounted(() => {
  loadSoftwares()
})
</script>

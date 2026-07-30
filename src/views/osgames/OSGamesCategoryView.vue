<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">分类管理</h1>
        <p class="text-muted-foreground mt-1">管理游戏分类，设置图标、名称和排序</p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />添加分类
      </Button>
    </div>

    <!-- 分类列表 -->
    <div v-if="loading" class="flex justify-center py-12">
      <Loader2 class="h-8 w-8 animate-spin" />
    </div>
    <div v-else-if="categories.length === 0" class="text-center py-12 text-muted-foreground">
      <Tags class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p>暂无分类</p>
      <p class="text-xs mt-2">点击上方按钮添加分类</p>
    </div>
    <div v-else class="grid gap-4">
      <Card v-for="category in sortedCategories" :key="category.id" class="hover:shadow-md transition-shadow">
        <CardContent class="p-4">
          <div class="flex items-center gap-4">
            <div class="text-2xl">{{ category.icon }}</div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold">{{ category.name }}</h3>
                <Badge variant="outline" class="text-xs">{{ category.slug }}</Badge>
                <Badge v-if="!category.is_active" variant="secondary" class="text-xs">已禁用</Badge>
              </div>
              <p class="text-sm text-muted-foreground">{{ category.description || '暂无描述' }}</p>
              <p class="text-xs text-muted-foreground mt-1">
                排序: {{ category.sort_order }} | 游戏数: {{ category.game_count || 0 }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <Button variant="ghost" size="icon" class="h-8 w-8" @click="moveUp(category)" :disabled="isFirst(category)">
                <ArrowUp class="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" class="h-8 w-8" @click="moveDown(category)" :disabled="isLast(category)">
                <ArrowDown class="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" @click="editCategory(category)">
                <Pencil class="mr-2 h-3 w-3" />编辑
              </Button>
              <Button variant="destructive" size="sm" @click="deleteCategory(category)">
                <Trash2 class="mr-2 h-3 w-3" />删除
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 添加/编辑分类对话框 -->
    <Dialog :open="showDialog" @update:open="(v) => { if (!v) closeDialog() }">
      <DialogContent class="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{{ editingCategory ? '编辑分类' : '添加分类' }}</DialogTitle>
          <DialogDescription>配置分类信息</DialogDescription>
        </DialogHeader>
        <div class="space-y-4 py-4">
          <div class="grid grid-cols-4 gap-4">
            <div class="col-span-1 space-y-2">
              <Label>图标</Label>
              <Input v-model="form.icon" placeholder="🎮" class="text-center text-xl" />
            </div>
            <div class="col-span-3 space-y-2">
              <Label>分类名称 *</Label>
              <Input v-model="form.name" placeholder="如：动作游戏" />
            </div>
          </div>
          <div class="space-y-2">
            <Label>网址标识 *</Label>
            <Input v-model="form.slug" placeholder="如：action（用于 URL）" />
            <p class="text-xs text-muted-foreground">用于 URL 的唯一标识，只能包含字母、数字、连字符</p>
          </div>
          <div class="space-y-2">
            <Label>描述</Label>
            <Textarea v-model="form.description" placeholder="分类描述..." rows="2" />
          </div>
          <div class="space-y-2">
            <Label>排序</Label>
            <Input v-model.number="form.sort_order" type="number" placeholder="数字越小越靠前" />
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" id="category-active" v-model="form.is_active" class="rounded" />
            <Label for="category-active" class="cursor-pointer">启用</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="closeDialog">取消</Button>
          <Button :disabled="saving" @click="saveCategory">
            <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tags, Loader2, Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-vue-next'
import { osgamesApi, type OSGamesCategory } from '@/api/osgames'

const loading = ref(false)
const categories = ref<OSGamesCategory[]>([])
const showDialog = ref(false)
const editingCategory = ref<OSGamesCategory | null>(null)
const saving = ref(false)

const form = ref({
  name: '',
  slug: '',
  icon: '🎮',
  description: '',
  sort_order: 0,
  is_active: true,
})

const sortedCategories = computed(() => {
  return [...categories.value].sort((a, b) => a.sort_order - b.sort_order)
})

function isFirst(category: OSGamesCategory) {
  const sorted = sortedCategories.value
  return sorted[0]?.id === category.id
}

function isLast(category: OSGamesCategory) {
  const sorted = sortedCategories.value
  return sorted[sorted.length - 1]?.id === category.id
}

async function loadCategories() {
  loading.value = true
  try {
    const res = await osgamesApi.categories()
    categories.value = res.data
  } catch (e: any) {
    alert('加载分类失败: ' + (e.response?.data?.error || e.message))
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  editingCategory.value = null
  form.value = {
    name: '',
    slug: '',
    icon: '🎮',
    description: '',
    sort_order: categories.value.length,
    is_active: true,
  }
  showDialog.value = true
}

function editCategory(category: OSGamesCategory) {
  editingCategory.value = category
  form.value = {
    name: category.name,
    slug: category.slug,
    icon: category.icon || '🎮',
    description: category.description || '',
    sort_order: category.sort_order,
    is_active: category.is_active,
  }
  showDialog.value = true
}

function closeDialog() {
  showDialog.value = false
  editingCategory.value = null
  form.value = {
    name: '',
    slug: '',
    icon: '🎮',
    description: '',
    sort_order: 0,
    is_active: true,
  }
}

async function saveCategory() {
  if (!form.value.name || !form.value.slug) {
    alert('请填写分类名称和网址标识')
    return
  }

  saving.value = true
  try {
    if (editingCategory.value) {
      await osgamesApi.updateCategory(editingCategory.value.id, form.value)
    } else {
      await osgamesApi.createCategory(form.value)
    }
    closeDialog()
    await loadCategories()
  } catch (e: any) {
    const errorMsg = e.response?.data?.error || e.response?.data?.slug?.[0] || e.message
    alert('保存失败: ' + errorMsg)
  } finally {
    saving.value = false
  }
}

async function deleteCategory(category: OSGamesCategory) {
  if (!confirm(`确定要删除分类 "${category.name}" 吗？\n注意：如果该分类下有游戏，删除可能会失败。`)) {
    return
  }
  try {
    await osgamesApi.deleteCategory(category.id)
    await loadCategories()
  } catch (e: any) {
    alert('删除失败: ' + (e.response?.data?.error || e.message))
  }
}

async function moveUp(category: OSGamesCategory) {
  const sorted = sortedCategories.value
  const idx = sorted.findIndex(c => c.id === category.id)
  if (idx <= 0) return

  const prev = sorted[idx - 1]
  if (!prev) return
  const currentOrder = category.sort_order
  const prevOrder = prev.sort_order

  try {
    await Promise.all([
      osgamesApi.updateCategory(category.id, { sort_order: prevOrder }),
      osgamesApi.updateCategory(prev.id, { sort_order: currentOrder }),
    ])
    await loadCategories()
  } catch (e: any) {
    alert('操作失败: ' + (e.response?.data?.error || e.message))
  }
}

async function moveDown(category: OSGamesCategory) {
  const sorted = sortedCategories.value
  const idx = sorted.findIndex(c => c.id === category.id)
  if (idx >= sorted.length - 1) return

  const next = sorted[idx + 1]
  if (!next) return
  const currentOrder = category.sort_order
  const nextOrder = next.sort_order

  try {
    await Promise.all([
      osgamesApi.updateCategory(category.id, { sort_order: nextOrder }),
      osgamesApi.updateCategory(next.id, { sort_order: currentOrder }),
    ])
    await loadCategories()
  } catch (e: any) {
    alert('操作失败: ' + (e.response?.data?.error || e.message))
  }
}

onMounted(() => {
  loadCategories()
})
</script>

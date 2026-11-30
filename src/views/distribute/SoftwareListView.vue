<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">软件管理</h1>
        <p class="text-muted-foreground">管理你的软件和版本发布</p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="mr-2 h-4 w-4" />添加软件
      </Button>
    </div>

    <!-- 软件列表 -->
    <Card>
      <CardHeader>
        <CardTitle>我的软件</CardTitle>
        <CardDescription>共 {{ softwares.length }} 个软件</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="flex justify-center py-8">
          <Loader2 class="h-8 w-8 animate-spin text-primary" />
        </div>
        <div v-else-if="softwares.length === 0" class="text-center py-8 text-muted-foreground">
          <Package class="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>还没有软件，点击上方按钮添加</p>
        </div>
        <div v-else class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card v-for="software in softwares" :key="software.id" class="cursor-pointer hover:shadow-md transition-shadow" @click="goToDetail(software.id)">
            <CardHeader class="pb-3">
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3">
                  <div class="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Box class="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle class="text-base">{{ software.name }}</CardTitle>
                    <CardDescription class="text-xs">{{ software.slug }}</CardDescription>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child @click.stop>
                    <Button variant="ghost" size="icon" class="h-8 w-8">
                      <MoreVertical class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @click="openEditDialog(software)">
                      <Edit class="mr-2 h-4 w-4" />编辑
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="goToVersions(software.id)">
                      <GitBranch class="mr-2 h-4 w-4" />版本管理
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="handleResetToken(software.id)">
                      <RefreshCw class="mr-2 h-4 w-4" :class="{ 'animate-spin': resettingToken === software.id }" />
                      重置 Token
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem class="text-destructive" @click="deleteSoftware(software.id)">
                      <Trash2 class="mr-2 h-4 w-4" />删除
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent class="pt-0">
              <p class="text-sm text-muted-foreground line-clamp-2 mb-3">{{ software.description || '暂无描述' }}</p>
              <div class="flex items-center gap-2 flex-wrap">
                <Badge v-for="platform in software.platforms" :key="platform" variant="secondary" class="text-xs">
                  {{ platform }}
                </Badge>
                <Badge v-if="software.version_count > 0" variant="default" class="text-xs">
                  {{ software.version_count }} 个版本
                </Badge>
              </div>
              <div class="mt-4 pt-3 border-t">
                <div class="flex items-center justify-between group/token">
                  <div class="flex flex-col gap-1">
                    <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">访问令牌 (Token)</span>
                    <code class="text-xs font-mono bg-muted/50 px-2 py-1 rounded truncate max-w-[180px]">
                      {{ visibleTokenIds[software.id] ? software.token : maskToken(software.token) }}
                    </code>
                  </div>
                  <Button variant="ghost" size="icon" class="h-8 w-8" :title="visibleTokenIds[software.id] ? '隐藏' : '显示'" @click.stop="toggleTokenVisible(software.id)">
                    <EyeOff v-if="!visibleTokenIds[software.id]" class="h-4 w-4 opacity-50 group-hover/token:opacity-100" />
                    <Eye v-else class="h-4 w-4 opacity-50 group-hover/token:opacity-100" />
                  </Button>
                  <Button variant="ghost" size="icon" class="h-8 w-8" @click.stop="copyToClipboard(software.token || '', software.id)">
                    <Check v-if="copiedToken === software.id" class="h-4 w-4 text-green-500" />
                    <Copy v-else class="h-4 w-4 opacity-50 group-hover/token:opacity-100" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </CardContent>
    </Card>

    <!-- 创建/编辑对话框 -->
    <DialogRoot :open="dialogOpen" @update:open="onDialogOpenChange">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent
          class="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg"
          @interact-outside="onInteractOutside"
          @escape-key-down="onEscapeKeyDown"
        >
          <DialogHeader>
            <DialogTitle>{{ editingSoftware ? '编辑软件' : '添加软件' }}</DialogTitle>
            <DialogDescription>填写软件基本信息</DialogDescription>
          </DialogHeader>
          <div class="space-y-4 py-4">
            <div class="space-y-2">
              <Label>软件名称</Label>
              <Input v-model="form.name" placeholder="例如：MyApp" />
            </div>
            <div class="space-y-2">
              <Label>URL标识 (slug)</Label>
              <Input v-model="form.slug" placeholder="例如：myapp" />
              <p class="text-xs text-muted-foreground">用于客户端检查更新时的标识</p>
            </div>
            <div class="space-y-2">
              <Label>描述</Label>
              <Textarea v-model="form.description" placeholder="软件简介..." rows="3" />
            </div>
            <div class="space-y-2">
              <Label>支持平台</Label>
              <div class="flex gap-2 flex-wrap">
                <Badge
                  v-for="platform in ['Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Web']"
                  :key="platform"
                  :variant="form.platforms.includes(platform) ? 'default' : 'outline'"
                  class="cursor-pointer"
                  @click="togglePlatform(platform)"
                >
                  {{ platform }}
                </Badge>
              </div>
            </div>
            <div class="space-y-2">
              <Label>图标 URL (可选)</Label>
              <Input v-model="form.icon_url" placeholder="https://example.com/icon.png" />
            </div>
            <div class="space-y-2">
              <Label>官网 URL (可选)</Label>
              <Input v-model="form.website_url" placeholder="https://example.com" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" @click="closeDialog">取消</Button>
            <Button :disabled="submitting" @click="submitForm">
              <Loader2 v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
              {{ editingSoftware ? '保存' : '创建' }}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import {
  DialogRoot, DialogPortal, DialogOverlay, DialogContent,
} from 'radix-vue'
import { DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { softwareApi, type Software } from '@/api/distribute'
import { Plus, Box, MoreVertical, Edit, Trash2, GitBranch, Loader2, Package, RefreshCw, Copy, Check, Eye, EyeOff } from 'lucide-vue-next'

const router = useRouter()
const softwares = ref<Software[]>([])
const loading = ref(false)
const dialogOpen = ref(false)
const editingSoftware = ref<Software | null>(null)
const submitting = ref(false)
const resettingToken = ref<string | null>(null)
const copiedToken = ref<string | null>(null)
// 令牌默认遮罩（仅显示末 4 位），记录已切换为明文的软件 id
const visibleTokenIds = ref<Record<string, boolean>>({})
function maskToken(token?: string) {
  return '••••••' + (token || '').slice(-4)
}
function toggleTokenVisible(id: string) {
  visibleTokenIds.value[id] = !visibleTokenIds.value[id]
}
// 标志位：DropdownMenu 关闭期间忽略 Dialog 的关闭事件
let ignoreDialogClose = false

const form = ref({
  name: '',
  slug: '',
  description: '',
  platforms: [] as string[],
  icon_url: '',
  website_url: '',
})

async function loadSoftwares() {
  loading.value = true
  try {
    const res = await softwareApi.list()
    softwares.value = res.data
    await nextTick()
  } catch (error: any) {
    console.error('加载软件列表失败:', error)
    alert('加载软件列表失败: ' + errMsg(error, '未知错误'))
  } finally {
    loading.value = false
  }
}

function togglePlatform(platform: string) {
  const idx = form.value.platforms.indexOf(platform)
  if (idx > -1) {
    form.value.platforms.splice(idx, 1)
  } else {
    form.value.platforms.push(platform)
  }
}

function openCreateDialog() {
  editingSoftware.value = null
  resetForm()
  dialogOpen.value = true
}

function openEditDialog(software: Software) {
  form.value = {
    name: software.name,
    slug: software.slug,
    description: software.description || '',
    platforms: [...software.platforms],
    icon_url: software.icon_url || '',
    website_url: software.website_url || '',
  }
  editingSoftware.value = software
  // 设置标志位，防止 DropdownMenu 关闭事件把 Dialog 也关掉
  ignoreDialogClose = true
  dialogOpen.value = true
  // DropdownMenu 关闭动画结束后清除标志位
  setTimeout(() => {
    ignoreDialogClose = false
  }, 300)
}

function onDialogOpenChange(val: boolean) {
  if (!val && ignoreDialogClose) {
    // DropdownMenu 关闭触发的，忽略
    return
  }
  dialogOpen.value = val
  if (!val) {
    editingSoftware.value = null
  }
}

function onInteractOutside(event: Event) {
  if (ignoreDialogClose) {
    event.preventDefault()
  }
}

function onEscapeKeyDown(event: Event) {
  if (ignoreDialogClose) {
    event.preventDefault()
  }
}

function closeDialog() {
  dialogOpen.value = false
  editingSoftware.value = null
}

async function submitForm() {
  submitting.value = true
  try {
    if (editingSoftware.value) {
      await softwareApi.update(editingSoftware.value.id, form.value)
    } else {
      await softwareApi.create(form.value)
    }
    closeDialog()
    resetForm()
    await loadSoftwares()
  } catch (error: any) {
    alert('保存失败: ' + errMsg(error, '未知错误'))
  } finally {
    submitting.value = false
  }
}

async function deleteSoftware(id: string) {
  if (!confirm('确定要删除这个软件吗？所有版本数据也会被删除。')) return
  try {
    await softwareApi.delete(id)
    await loadSoftwares()
  } catch (error) {
    console.error('删除软件失败：', error)
  }
}

async function handleResetToken(id: string) {
  if (!confirm('确定要重置该软件的访问令牌吗？重置后，旧的令牌将立即失效，所有使用旧令牌的客户端将无法上报数据。')) return
  resettingToken.value = id
  try {
    const res = await softwareApi.resetToken(id)
    alert(`重置成功！新令牌为: ${res.data.token}\n请务必妥善保存。`)
    loadSoftwares()
  } catch (error) {
    console.error('重置令牌失败：', error)
    alert('重置令牌失败')
  } finally {
    resettingToken.value = null
  }
}

function copyToClipboard(text: string, id: string) {
  navigator.clipboard.writeText(text).then(() => {
    copiedToken.value = id
    setTimeout(() => {
      copiedToken.value = null
    }, 2000)
  })
}

// 统一提取后端错误文案：error → detail → 整个对象 JSON → e.message
function errMsg(e: any, fallback: string) {
  const d = e?.response?.data
  if (d && typeof d === 'object') {
    const msg = d.error || d.detail
    if (typeof msg === 'string' && msg) return msg
    return JSON.stringify(d)
  }
  return d || e?.message || fallback
}

function resetForm() {
  form.value = {
    name: '',
    slug: '',
    description: '',
    platforms: [],
    icon_url: '',
    website_url: '',
  }
}

function goToDetail(id: string) {
  router.push(`/dashboard/distribute/softwares/${id}`)
}

function goToVersions(id: string) {
  router.push(`/dashboard/distribute/softwares/${id}/versions`)
}

onMounted(loadSoftwares)
</script>

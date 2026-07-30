<template>
  <Dialog :open="show" @update:open="handleClose">
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <div class="flex items-center gap-2">
          <Badge :variant="getBadgeVariant(announcement?.announcement_type)">
            {{ getTypeLabel(announcement?.announcement_type) }}
          </Badge>
          <DialogTitle class="text-lg">{{ announcement?.title }}</DialogTitle>
        </div>
      </DialogHeader>
      <div class="py-4">
        <p class="text-sm text-muted-foreground whitespace-pre-wrap">{{ announcement?.content }}</p>
        <p v-if="announcement?.published_at" class="text-xs text-muted-foreground mt-4">
          发布时间: {{ formatDate(announcement.published_at) }}
        </p>
      </div>
      <DialogFooter class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <input
            type="checkbox"
            id="dont-show-again"
            v-model="dontShowAgain"
            class="h-4 w-4 rounded border-gray-300"
          />
          <Label for="dont-show-again" class="text-sm text-muted-foreground cursor-pointer">
            不再提示
          </Label>
        </div>
        <Button @click="handleClose(false)">
          关闭
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import type { Announcement } from '@/api/announcement'

const props = defineProps<{
  show: boolean
  announcement: Announcement | null
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'dismiss', announcement: Announcement, dontShowAgain: boolean): void
}>()

const dontShowAgain = ref(false)

// 每次打开弹窗时重置
watch(() => props.show, (newVal) => {
  if (newVal) {
    dontShowAgain.value = false
  }
})

function handleClose(value: boolean) {
  emit('update:show', value)
  if (!value && props.announcement) {
    emit('dismiss', props.announcement, dontShowAgain.value)
  }
}

function getTypeLabel(type?: string): string {
  const labels: Record<string, string> = {
    urgent: '紧急',
    update: '更新',
    operation: '运营',
    custom: '自定义',
  }
  return labels[type || ''] || type || ''
}

function getBadgeVariant(type?: string): 'default' | 'destructive' | 'secondary' | 'outline' {
  switch (type) {
    case 'urgent':
      return 'destructive'
    case 'update':
      return 'default'
    case 'operation':
      return 'secondary'
    default:
      return 'outline'
  }
}

function formatDate(date: string): string {
  return new Date(date).toLocaleString('zh-CN')
}
</script>

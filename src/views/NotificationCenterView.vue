<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-3xl font-bold tracking-tight">通知中心</h2>
      <div class="flex gap-2">
        <Button v-if="hasUnreadSystem" variant="outline" size="sm" @click="markAllAsRead">
          全部标记已读
        </Button>
        <Button variant="outline" size="sm" @click="notificationStore.fetchNotifications">
          <RefreshCw class="mr-2 h-4 w-4" />刷新
        </Button>
      </div>
    </div>

    <div v-if="notificationStore.loading" class="flex justify-center py-10">
      <Loader2 class="h-10 w-10 animate-spin text-primary" />
    </div>

    <div v-else-if="notificationStore.notifications.length === 0" class="text-center py-20 border rounded-lg bg-card">
      <BellOff class="h-12 w-12 mx-auto mb-4 opacity-20" />
      <p class="text-muted-foreground">暂无任何通知</p>
    </div>

    <div v-else class="space-y-4">
      <Card v-for="n in notificationStore.notifications" :key="n.id" :class="[!n.is_read ? 'border-primary/50 bg-primary/5' : '']">
        <CardHeader class="pb-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Badge :variant="getBadgeVariant(n.type)">{{ getTypeName(n.type) }}</Badge>
              <CardTitle class="text-lg">{{ n.title }}</CardTitle>
            </div>
            <span class="text-xs text-muted-foreground">{{ formatDate(n.created_at) }}</span>
          </div>
        </CardHeader>
        <CardContent>
          <p class="text-sm leading-relaxed mb-4">{{ n.content }}</p>
          
          <!-- 邀请函处理 -->
          <div v-if="n.type === 'invitation' && n.status === 'pending'" class="flex gap-3">
            <Button size="sm" @click="handleAction(n.id, 'accept')">
              <Check class="mr-2 h-4 w-4" />接受邀请
            </Button>
            <Button size="sm" variant="outline" @click="handleAction(n.id, 'reject')">
              <X class="mr-2 h-4 w-4" />拒绝
            </Button>
          </div>

          <!-- 已处理状态 -->
          <div v-else-if="n.status === 'accepted'" class="flex items-center gap-2 text-sm text-green-600 font-medium">
            <CheckCircle2 class="h-4 w-4" /> 已接受
          </div>
          <div v-else-if="n.status === 'rejected'" class="flex items-center gap-2 text-sm text-muted-foreground font-medium">
            <XCircle class="h-4 w-4" /> 已拒绝
          </div>
          <div v-else-if="n.status === 'read' || n.is_read" class="flex items-center gap-2 text-sm text-muted-foreground">
            <Eye class="h-4 w-4" /> 已读
          </div>
          <Button v-if="!n.is_read" variant="ghost" size="sm" @click="handleAction(n.id, 'mark_read')">
            标记已读
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useNotificationStore } from '@/stores/notification'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  BellOff, Loader2, RefreshCw, Check, X, 
  CheckCircle2, XCircle, Eye 
} from 'lucide-vue-next'

const notificationStore = useNotificationStore()

const hasUnreadSystem = computed(() => 
  notificationStore.notifications.some(n => !n.is_read)
)

async function markAllAsRead() {
  const unreadList = notificationStore.notifications.filter(n => !n.is_read)
  for (const n of unreadList) {
    await notificationStore.markRead(n.id)
  }
}

async function handleAction(id: number, action: 'accept' | 'reject' | 'mark_read') {
  try {
    await notificationStore.handleAction(id, action)
  } catch (e: any) {
    alert(e.response?.data?.detail || '操作失败')
  }
}

function getTypeName(type: string) {
  return type === 'invitation' ? '团队邀请' : '系统通知'
}

function getBadgeVariant(type: string) {
  return type === 'invitation' ? 'default' : 'secondary'
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  notificationStore.fetchNotifications()
})
</script>

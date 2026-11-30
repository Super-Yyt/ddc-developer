import { defineStore } from 'pinia'
import api from '@/api/client'

// 统一错误文案：error → detail → JSON.stringify(对象) → message → 兜底
function errMsg(e: any, fallback: string): string {
  const d = e?.response?.data
  const raw = d?.error || d?.detail || e?.message
  if (typeof raw === 'string') return raw
  return raw ? JSON.stringify(raw) : fallback
}

export const useNotificationStore = defineStore('notification', {
  state: () => ({
    notifications: [] as any[],
    loading: false,
    error: null as string | null,
    lastFetched: 0
  }),
  getters: {
    hasUnread: (state) => {
      return state.notifications.some(n => !n.is_read)
    },
    unreadCount: (state) => {
      return state.notifications.filter(n => !n.is_read).length
    }
  },
  actions: {
    async fetchNotifications() {
      // 避免极短时间内重复请求
      if (Date.now() - this.lastFetched < 2000) return
      
      this.loading = true
      try {
        const res = await api.get('/accounts/notifications/')
        this.notifications = res.data
        this.lastFetched = Date.now()
        this.error = null
      } catch (e: any) {
        this.error = errMsg(e, '获取通知失败')
        console.error('获取通知失败', e)
      } finally {
        this.loading = false
      }
    },
    async markRead(id: number) {
      try {
        await api.post(`/accounts/notifications/${id}/mark_read/`)
        const n = this.notifications.find(i => i.id === id)
        if (n) n.is_read = true
        this.error = null
      } catch (e: any) {
        this.error = errMsg(e, '标记已读失败')
        console.error('标记已读失败', e)
      }
    },
    async handleAction(id: number, action: 'accept' | 'reject' | 'mark_read') {
      try {
        await api.post(`/accounts/notifications/${id}/${action}/`)
        // 操作成功后强制刷新列表：先清零 lastFetched 绕过 2 秒节流，否则旧按钮可重复点击
        this.lastFetched = 0
        await this.fetchNotifications()
      } catch (e) {
        throw e
      }
    }
  }
})

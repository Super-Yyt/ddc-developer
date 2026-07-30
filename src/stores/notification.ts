import { defineStore } from 'pinia'
import api from '@/api/client'

export const useNotificationStore = defineStore('notification', {
  state: () => ({
    notifications: [] as any[],
    loading: false,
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
      } catch (e) {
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
      } catch (e) {
        console.error('标记已读失败', e)
      }
    },
    async handleAction(id: number, action: 'accept' | 'reject' | 'mark_read') {
      try {
        await api.post(`/accounts/notifications/${id}/${action}/`)
        // 简单处理：直接刷新列表
        await this.fetchNotifications()
      } catch (e) {
        throw e
      }
    }
  }
})

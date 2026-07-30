import { ref, onMounted, onUnmounted } from 'vue'
import { announcementApi, type Announcement } from '@/api/announcement'

export function useAnnouncement(tokens: string[]) {
  const ws = ref<WebSocket | null>(null)
  const announcements = ref<Announcement[]>([])
  const connected = ref(false)
  const newAnnouncement = ref<Announcement | null>(null)

  function connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    ws.value = new WebSocket(`${protocol}//${window.location.host}/ws/announcements/`)

    ws.value.onopen = () => {
      connected.value = true
      // 订阅软件公告
      ws.value?.send(JSON.stringify({ action: 'subscribe', software_tokens: tokens }))
    }

    ws.value.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'announcement') {
        newAnnouncement.value = data.data
        announcements.value.unshift(data.data)
      }
    }

    ws.value.onclose = () => {
      connected.value = false
      // 自动重连
      setTimeout(connect, 3000)
    }
  }

  function disconnect() {
    ws.value?.close()
    ws.value = null
  }

  async function loadAnnouncements(token: string) {
    const res = await announcementApi.clientList(token)
    announcements.value = res.data
  }

  onMounted(() => {
    if (tokens.length > 0) {
      connect()
    }
  })

  onUnmounted(() => {
    disconnect()
  })

  return {
    ws,
    announcements,
    connected,
    newAnnouncement,
    connect,
    disconnect,
    loadAnnouncements,
  }
}

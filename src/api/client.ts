import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  // 公开接口（如内测商店）显式跳过认证，避免携带过期 Bearer 触发 401
  if (config.headers['X-Skip-Auth-Refresh'] !== 'true') {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401 单飞刷新：并发多个 401 时只发起一次 refresh，其余请求等待同一个 Promise，
// 避免后端 ROTATE_REFRESH_TOKENS + BLACKLIST 下第二个 refresh 用旧 token 被拒而误登出。
let refreshPromise: Promise<string> | null = null

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry && originalRequest.headers?.['X-Skip-Auth-Refresh'] !== 'true') {
      originalRequest._retry = true
      try {
        refreshPromise ??= (async () => {
          const refreshToken = localStorage.getItem('refresh_token')
          if (!refreshToken) throw new Error('No refresh token')
          const response = await axios.post(`${API_BASE_URL}/accounts/token/refresh/`, { refresh: refreshToken })
          localStorage.setItem('access_token', response.data.access)
          // 后端 ROTATE_REFRESH_TOKENS=True：每次刷新都会下发新的 refresh token。
          // 之前只保存 access、丢弃新 refresh，初始登录 7 天后 refresh 过期，用户就会被强制登出。
          if (response.data.refresh) localStorage.setItem('refresh_token', response.data.refresh)
          return response.data.access as string
        })().finally(() => { refreshPromise = null })
        const access = await refreshPromise
        originalRequest.headers.Authorization = `Bearer ${access}`
        return api(originalRequest)
      } catch {
        // 只清除 token，保留 theme / locale 等用户偏好；带回跳地址，登录后可回到原页面
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        if (window.location.pathname !== '/login') {
          window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash)
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api

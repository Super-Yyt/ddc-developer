import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry && originalRequest.headers?.['X-Skip-Auth-Refresh'] !== 'true') {
      originalRequest._retry = true
      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (!refreshToken) throw new Error('No refresh token')
        const response = await axios.post(`${API_BASE_URL}/accounts/token/refresh/`, { refresh: refreshToken })
        localStorage.setItem('access_token', response.data.access)
        // 后端 ROTATE_REFRESH_TOKENS=True：每次刷新都会下发新的 refresh token。
        // 之前只保存 access、丢弃新 refresh，初始登录 7 天后 refresh 过期，用户就会被强制登出。
        if (response.data.refresh) localStorage.setItem('refresh_token', response.data.refresh)
        originalRequest.headers.Authorization = `Bearer ${response.data.access}`
        return api(originalRequest)
      } catch { localStorage.clear(); window.location.href = '/login' }
    }
    return Promise.reject(error)
  }
)

export default api

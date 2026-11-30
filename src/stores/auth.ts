import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, AuthTokens } from '@/types/user'
import api from '@/api/client'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const accessToken = ref<string>(localStorage.getItem('access_token') || '')
  const refreshToken = ref<string>(localStorage.getItem('refresh_token') || '')
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const isAuthenticated = computed(() => !!accessToken.value && !!user.value)

  function setTokens(tokens: AuthTokens) {
    accessToken.value = tokens.access_token
    refreshToken.value = tokens.refresh_token
    localStorage.setItem('access_token', tokens.access_token)
    localStorage.setItem('refresh_token', tokens.refresh_token)
  }

  function clearTokens() {
    accessToken.value = ''
    refreshToken.value = ''
    user.value = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  async function fetchUser() {
    if (!accessToken.value) return null
    isLoading.value = true
    try {
      const response = await api.get<User>('/accounts/user/me/')
      user.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.detail || '获取用户信息失败'
      if (err.response?.status === 401) clearTokens()
      throw err
    } finally { isLoading.value = false }
  }

  async function updateUser(data: Partial<User>) {
    isLoading.value = true
    try {
      const response = await api.put<User>('/accounts/user/me/', data)
      user.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.detail || '更新用户信息失败'
      throw err
    } finally { isLoading.value = false }
  }

  function loginWithSSO() {
    const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
    // 传 ?next= 参数指定登录后跳转地址，避免依赖后端默认值
    const callbackUrl = `${window.location.origin}/callback`
    window.location.href = `${backendUrl}/accounts/oidc/login/?next=${encodeURIComponent(callbackUrl)}`
  }

  async function logout() {
    clearTokens()
    // 调用后端 OIDC 登出接口，获取 SSO 退出 URL
    const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
    const currentOrigin = window.location.origin
    
    try {
      const response = await fetch(
        `${backendUrl}/accounts/oidc/logout/?next=${encodeURIComponent(currentOrigin + '/')}`,
        { signal: AbortSignal.timeout(8000) }
      )
      const data = await response.json()
      
      if (data.logout_url) {
        // 有 OIDC 退出 URL，先打开退出页面（在新窗口或当前窗口）
        // 使用延时确保当前页面已经清理完毕
        setTimeout(() => {
          window.location.href = data.logout_url
        }, 100)
      } else if (data.redirect_url) {
        // 直接跳转到回调地址
        window.location.href = data.redirect_url
      } else {
        // 默认回到首页
        window.location.href = '/'
      }
    } catch (e) {
      // 如果请求失败，直接回到首页
      window.location.href = '/'
    }
  }

  async function init() {
    // 守卫每次导航都会调用 init：只在有 token 且尚未加载用户时请求，避免每次路由切换重复 GET /user/me/
    if (accessToken.value && !user.value) await fetchUser()
  }

  return { user, accessToken, refreshToken, isLoading, error, isAuthenticated, setTokens, clearTokens, fetchUser, updateUser, loginWithSSO, logout, init }
})

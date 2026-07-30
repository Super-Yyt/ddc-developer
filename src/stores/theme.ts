import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type Theme = 'light' | 'dark' | 'system'

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<Theme>((localStorage.getItem('theme') as Theme) || 'system')

  // 获取系统主题
  function getSystemTheme(): 'light' | 'dark' {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  // 应用主题
  function applyTheme(t: Theme) {
    const root = document.documentElement
    const effectiveTheme = t === 'system' ? getSystemTheme() : t
    
    if (effectiveTheme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }

  // 设置主题
  function setTheme(t: Theme) {
    theme.value = t
    localStorage.setItem('theme', t)
    applyTheme(t)
  }

  // 切换主题
  function toggleTheme() {
    const currentEffective = theme.value === 'system' ? getSystemTheme() : theme.value
    setTheme(currentEffective === 'dark' ? 'light' : 'dark')
  }

  // 监听系统主题变化
  function initTheme() {
    applyTheme(theme.value)
    
    // 监听系统主题变化
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (theme.value === 'system') {
        applyTheme('system')
      }
    })
  }

  return {
    theme,
    setTheme,
    toggleTheme,
    initTheme,
  }
})

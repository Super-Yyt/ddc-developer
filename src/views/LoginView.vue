<template>
  <div class="flex min-h-[calc(100vh-8rem)] items-center justify-center relative">
    <!-- 主题切换按钮 -->
    <Button variant="ghost" size="icon" class="absolute top-4 right-4" @click="toggleTheme" :title="t('auth.toggleTheme')">
      <Sun class="h-4 w-4 dark:hidden" />
      <Moon class="h-4 w-4 hidden dark:block" />
    </Button>
    
    <Card class="w-full max-w-md">
      <CardHeader class="text-center">
        <div class="flex justify-center mb-4">
          <div class="p-3 rounded-full bg-primary/10">
            <Code2 class="h-8 w-8 text-primary" />
          </div>
        </div>
        <CardTitle class="text-2xl">{{ t('auth.developerLogin') }}</CardTitle>
        <CardDescription>{{ t('auth.loginDescription') }}</CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <Button class="w-full" size="lg" @click="handleSSOLogin" :disabled="isLoading">
          <UserCircle class="mr-2 h-5 w-5" />{{ isLoading ? t('auth.redirecting') : t('auth.cloudLogin') }}
        </Button>
        <div class="relative">
          <div class="absolute inset-0 flex items-center"><span class="w-full border-t" /></div>
          <div class="relative flex justify-center text-xs uppercase">
            <span class="bg-card px-2 text-muted-foreground">{{ t('auth.orUse') }}</span>
          </div>
        </div>
        <Button variant="outline" class="w-full" @click="$router.push('/')">{{ t('auth.backHome') }}</Button>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Code2, UserCircle, Sun, Moon } from 'lucide-vue-next'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const isLoading = ref(false)

function handleSSOLogin() {
  isLoading.value = true
  // 守卫带来的 ?redirect= 需跨 SSO 跳转保留：存 sessionStorage，由 CallbackView 取回
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    sessionStorage.setItem('login_redirect', redirect)
  }
  authStore.loginWithSSO()
}

function toggleTheme() {
  themeStore.toggleTheme()
}
</script>

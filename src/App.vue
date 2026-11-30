<template>
  <div class="min-h-screen bg-background">
    <header class="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <div class="container flex h-14 items-center">
        <router-link to="/" class="mr-6 flex items-center space-x-2">
          <Code2 class="h-6 w-6 text-primary" />
        </router-link>
        <nav class="flex items-center gap-6 flex-1">
          <router-link to="/" class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{{ t('app.home') }}</router-link>
          <router-link to="/store" class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{{ t('app.store') }}</router-link>
          <router-link to="/beta-store" class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{{ t('app.betaStore') }}</router-link>
          <router-link
            v-if="authStore.isAuthenticated"
            to="/dashboard"
            class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            active-class="text-foreground"
          >
            {{ t('app.dashboard') }}
          </router-link>
        </nav>
        <div class="flex items-center space-x-4">
          <LanguageSwitcher />
          <template v-if="authStore.isAuthenticated">
            <Button v-if="authStore.user?.is_staff" variant="outline" size="sm" @click="$router.push('/admin-panel')">
              <Shield class="mr-2 h-4 w-4" />{{ t('app.admin') }}
            </Button>
            <Button variant="ghost" size="sm" @click="$router.push('/profile')">
              <User class="mr-2 h-4 w-4" />{{ authStore.user?.nickname || t('app.profile') }}
            </Button>
            <Button variant="outline" size="sm" @click="handleLogout">
              <LogOut class="mr-2 h-4 w-4" />{{ t('app.logout') }}
            </Button>
          </template>
          <template v-else>
            <Button size="sm" @click="$router.push('/login')">
              <LogIn class="mr-2 h-4 w-4" />{{ t('app.login') }}
            </Button>
          </template>
        </div>
      </div>
    </header>
    <main class="container py-6"><router-view /></main>
    <footer class="border-t py-6">
      <div class="container text-center text-sm text-muted-foreground">
        © 2026 Dynamic Developer | <a href="https://dy.ci" target="_blank" rel="noopener noreferrer">{{ t('app.feedback') }}</a>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import { Code2, User, LogOut, LogIn, Shield } from 'lucide-vue-next'

const { t } = useI18n()
const authStore = useAuthStore()

// logout() 内部已通过 location.href 跳转 SSO 退出页，这里不再做路由跳转
async function handleLogout() {
  await authStore.logout()
}
</script>

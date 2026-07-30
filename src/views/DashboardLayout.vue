<template>
  <div class="flex min-h-screen">
    <!-- 侧栏 -->
    <aside class="hidden md:flex w-64 flex-col border-r bg-card">
      <!-- Logo -->
      <div class="flex h-14 items-center border-b px-6">
        <router-link to="/dashboard" class="flex items-center gap-2 font-bold">
          <Code2 class="h-5 w-5 text-primary" />
          <span>Dynamic Developer</span>
        </router-link>
      </div>

      <!-- 导航菜单 -->
      <nav class="flex-1 overflow-y-auto py-4 px-3">
        <!-- 概览 -->
        <div class="space-y-1">
          <router-link
            to="/dashboard"
            :class="[
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              route.path === '/dashboard'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            ]"
          >
            <LayoutDashboard class="h-4 w-4" />
            {{ t('dashboard.nav.overview') }}
          </router-link>
          <router-link
            to="/dashboard/notifications"
            :class="[
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              route.path === '/dashboard/notifications'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            ]"
          >
            <div class="relative">
              <Bell class="h-4 w-4" />
              <span v-if="notificationStore.hasUnread" class="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-red-500"></span>
            </div>
            {{ t('dashboard.nav.notifications') }}
          </router-link>
        </div>

        <!-- Dynamic 板块 -->
        <div class="mt-6">
          <div
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
            @click="dynamicOpen = !dynamicOpen"
          >
            <Zap class="h-4 w-4" />
            Dynamic Dev
            <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', dynamicOpen && 'rotate-180']" />
          </div>
          <div v-show="dynamicOpen" class="mt-1 ml-4 space-y-1">
            <router-link
              to="/dashboard/dynamic"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path === '/dashboard/dynamic'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Rss class="h-4 w-4" />
              {{ t('dashboard.nav.dynamic') }}
            </router-link>
            <router-link
              to="/dashboard/distribute/storages"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/distribute/storages')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <HardDriveIcon class="h-4 w-4" />
              {{ t('dashboard.nav.storages') }}
            </router-link>
            <router-link
              to="/dashboard/distribute/softwares"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/distribute/softwares')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Package class="h-4 w-4" />
              {{ t('dashboard.nav.distribution') }}
            </router-link>
            <router-link
              to="/dashboard/distribute/announcements"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/distribute/announcements')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Megaphone class="h-4 w-4" />
              {{ t('dashboard.nav.announcements') }}
            </router-link>
            <router-link
              to="/dashboard/config"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/config')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <Settings2 class="h-4 w-4" />
              {{ t('dashboard.nav.cloudConfig') }}
            </router-link>
            <router-link
                to="/dashboard/telemetry"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/telemetry')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Activity class="h-4 w-4" />
                {{ t('dashboard.nav.telemetry') }}
              </router-link>
              <router-link
                to="/dashboard/oauth2/applications"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/oauth2')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
              >
                <KeyRound class="h-4 w-4" />
                OAuth2 App
              </router-link>
            </div>
          </div>

        <!-- Dynamic Store 板块 -->
        <div class="mt-6">
          <div
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
            @click="storeOpen = !storeOpen"
          >
            <Store class="h-4 w-4" />
            Dynamic Store
            <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', storeOpen && 'rotate-180']" />
          </div>
          <div v-show="storeOpen" class="mt-1 ml-4 space-y-1">
            <router-link
              to="/dashboard/store"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path === '/dashboard/store' || (route.path.startsWith('/dashboard/store') && !route.path.includes('my-apps') && !route.path.includes('manage'))
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Store class="h-4 w-4" />
              {{ t('dashboard.nav.appStore') }}
            </router-link>
            <router-link
              to="/dashboard/store/my-apps"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.includes('my-apps')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Package class="h-4 w-4" />
              {{ t('dashboard.nav.myApps') }}
            </router-link>
            <router-link
              v-if="authStore.user?.is_staff"
              to="/dashboard/store/manage"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/store/manage')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Settings class="h-4 w-4" />
              {{ t('dashboard.nav.manageStore') }}
            </router-link>
          </div>
        </div>

        <!-- OSGames 板块 -->
        <div class="mt-6">
          <div
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
            @click="osgamesOpen = !osgamesOpen"
          >
            <Gamepad2 class="h-4 w-4" />
            OSGames
            <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', osgamesOpen && 'rotate-180']" />
          </div>
          <div v-show="osgamesOpen" class="mt-1 ml-4 space-y-1">
            <router-link
              to="/dashboard/osgames/games"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path === '/dashboard/osgames/games' || route.path.startsWith('/dashboard/osgames/games/')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Gamepad2 class="h-4 w-4" />
              {{ t('dashboard.nav.myGames') }}
            </router-link>
            <router-link
              v-if="authStore.user?.is_staff"
              to="/dashboard/osgames/manage"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/osgames/manage')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
            >
              <Shield class="h-4 w-4" />
              {{ t('dashboard.nav.manageGames') }}
            </router-link>
            <a
              href="https://osgam.es"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ExternalLink class="h-4 w-4" />
              {{ t('dashboard.nav.visitGames') }}
            </a>
          </div>
        </div>
      </nav>

      <!-- 用户信息 -->
      <div class="border-t p-4">
        <div class="flex items-center gap-3">
          <div class="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <User class="h-4 w-4 text-primary" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium truncate">{{ authStore.user?.nickname || authStore.user?.username }}</p>
            <p class="text-xs text-muted-foreground truncate">{{ authStore.user?.email }}</p>
          </div>
          <Button variant="ghost" size="icon" class="h-8 w-8" @click="handleLogout">
            <LogOut class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="sticky top-0 z-50 flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur px-6">
        <Button variant="ghost" size="icon" class="md:hidden" @click="mobileMenuOpen = !mobileMenuOpen">
          <Menu class="h-5 w-5" />
        </Button>
        <div class="flex-1">
          <h2 class="text-lg font-semibold">{{ currentPageTitle }}</h2>
        </div>
        <div class="flex items-center gap-2">
          <Button variant="ghost" size="icon" @click="toggleTheme" :title="t('dashboard.nav.toggleTheme')">
            <Sun class="h-4 w-4 dark:hidden" />
            <Moon class="h-4 w-4 hidden dark:block" />
          </Button>
          <Button variant="ghost" size="sm" @click="$router.push('/profile')">
            <Settings class="mr-2 h-4 w-4" />{{ t('dashboard.nav.settings') }}
          </Button>
        </div>
      </header>
      <main class="flex-1 p-6 overflow-auto">
        <router-view />
      </main>
    </div>

    <!-- 移动端侧栏 -->
    <div v-if="mobileMenuOpen" class="fixed inset-0 z-50 md:hidden">
      <div class="absolute inset-0 bg-black/50" @click="mobileMenuOpen = false" />
      <aside class="absolute left-0 top-0 bottom-0 w-64 bg-card border-r flex flex-col overflow-y-auto">
        <!-- Logo -->
        <div class="flex h-14 items-center border-b px-6">
          <router-link to="/dashboard" class="flex items-center gap-2 font-bold" @click="mobileMenuOpen = false">
            <Code2 class="h-5 w-5 text-primary" />
            <span>Dynamic Developer</span>
          </router-link>
        </div>

        <!-- 导航菜单 -->
        <nav class="flex-1 overflow-y-auto py-4 px-3">
          <!-- 概览 -->
          <div class="space-y-1">
            <router-link
              to="/dashboard"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path === '/dashboard'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <LayoutDashboard class="h-4 w-4" />
              概览
            </router-link>
            <router-link
              to="/dashboard/notifications"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path === '/dashboard/notifications'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <div class="relative">
                <Bell class="h-4 w-4" />
                <span v-if="notificationStore.hasUnread" class="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-red-500"></span>
              </div>
              通知中心
            </router-link>
          </div>

          <!-- Dynamic 板块 -->
          <div class="mt-6">
            <div
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
              @click="dynamicOpen = !dynamicOpen"
            >
              <Zap class="h-4 w-4" />
              Dynamic Dev
              <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', dynamicOpen && 'rotate-180']" />
            </div>
            <div v-show="dynamicOpen" class="mt-1 ml-4 space-y-1">
              <router-link
                to="/dashboard/dynamic"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path === '/dashboard/dynamic'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Rss class="h-4 w-4" />
                {{ t('dashboard.nav.dynamic') }}
              </router-link>
              <router-link
                to="/dashboard/distribute/storages"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/distribute/storages')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <HardDriveIcon class="h-4 w-4" />
                {{ t('dashboard.nav.storages') }}
              </router-link>
              <router-link
                to="/dashboard/distribute/softwares"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/distribute/softwares')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Package class="h-4 w-4" />
                {{ t('dashboard.nav.distribution') }}
              </router-link>
              <router-link
                to="/dashboard/distribute/announcements"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/distribute/announcements')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Megaphone class="h-4 w-4" />
              {{ t('dashboard.nav.announcements') }}
            </router-link>
            <router-link
              to="/dashboard/telemetry"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/telemetry')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <Activity class="h-4 w-4" />
              {{ t('dashboard.nav.telemetry') }}
            </router-link>
            <router-link
              to="/dashboard/oauth2/applications"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/oauth2')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <KeyRound class="h-4 w-4" />
              OAuth2 App
            </router-link>
            <router-link
              to="/dashboard/config"
              :class="[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                route.path.startsWith('/dashboard/config')
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              ]"
              @click="mobileMenuOpen = false"
            >
              <Settings2 class="h-4 w-4" />
              {{ t('dashboard.nav.cloudConfig') }}
            </router-link>
          </div>
        </div>

          <!-- Dynamic Store 板块 -->
          <div class="mt-6">
            <div
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
              @click="storeOpen = !storeOpen"
            >
              <Store class="h-4 w-4" />
              Dynamic Store
              <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', storeOpen && 'rotate-180']" />
            </div>
            <div v-show="storeOpen" class="mt-1 ml-4 space-y-1">
              <router-link
                to="/dashboard/store"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path === '/dashboard/store' || (route.path.startsWith('/dashboard/store') && !route.path.includes('my-apps') && !route.path.includes('manage'))
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Store class="h-4 w-4" />
                {{ t('dashboard.nav.appStore') }}
              </router-link>
              <router-link
                to="/dashboard/store/my-apps"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.includes('my-apps')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Package class="h-4 w-4" />
                {{ t('dashboard.nav.myApps') }}
              </router-link>
              <router-link
                v-if="authStore.user?.is_staff"
                to="/dashboard/store/manage"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/store/manage')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Settings class="h-4 w-4" />
                {{ t('dashboard.nav.manageStore') }}
              </router-link>
            </div>
          </div>

          <!-- OSGames 板块 -->
          <div class="mt-6">
            <div
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer"
              @click="osgamesOpen = !osgamesOpen"
            >
              <Gamepad2 class="h-4 w-4" />
              OSGames
              <ChevronDown :class="['ml-auto h-4 w-4 transition-transform', osgamesOpen && 'rotate-180']" />
            </div>
            <div v-show="osgamesOpen" class="mt-1 ml-4 space-y-1">
              <router-link
                to="/dashboard/osgames/games"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path === '/dashboard/osgames/games' || route.path.startsWith('/dashboard/osgames/games/')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Gamepad2 class="h-4 w-4" />
                {{ t('dashboard.nav.myGames') }}
              </router-link>
              <router-link
                v-if="authStore.user?.is_staff"
                to="/dashboard/osgames/manage"
                :class="[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  route.path.startsWith('/dashboard/osgames/manage')
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
                @click="mobileMenuOpen = false"
              >
                <Shield class="h-4 w-4" />
                {{ t('dashboard.nav.manageGames') }}
              </router-link>
              <a
                href="https://osgam.es"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ExternalLink class="h-4 w-4" />
                {{ t('dashboard.nav.visitGames') }}
              </a>
            </div>
          </div>
        </nav>

        <!-- 用户信息 -->
        <div class="border-t p-4">
          <div class="flex items-center gap-3">
            <div class="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <User class="h-4 w-4 text-primary" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium truncate">{{ authStore.user?.nickname || authStore.user?.username }}</p>
              <p class="text-xs text-muted-foreground truncate">{{ authStore.user?.email }}</p>
            </div>
            <Button variant="ghost" size="icon" class="h-8 w-8" @click="handleLogout">
              <LogOut class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notification'
import { Button } from '@/components/ui/button'
import {
  Code2, LayoutDashboard, User, Settings, LogOut, Menu,
  Zap, Gamepad2, ChevronDown, Package, Rss, HardDriveIcon,
  Sun, Moon, ExternalLink, Store, Megaphone, Shield, Activity, Settings2, Bell, KeyRound
} from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const notificationStore = useNotificationStore()
const mobileMenuOpen = ref(false)
const dynamicOpen = ref(true)
const storeOpen = ref(true)
const osgamesOpen = ref(true)

onMounted(() => {
  notificationStore.fetchNotifications()
  // 每 30 秒轮询一次通知
  const timer = setInterval(() => notificationStore.fetchNotifications(), 30000)
  onUnmounted(() => clearInterval(timer))
})

function toggleTheme() {
  themeStore.toggleTheme()
}

const pageTitleKeys: Record<string, string> = {
  '/dashboard/dynamic': 'dynamic',
  '/dashboard/oauth2/applications': 'oauth',
  '/dashboard/osgames/games': 'myGames',
  '/dashboard/osgames/manage': 'manageGames',
  '/dashboard/osgames/categories': 'gameCategories',
  '/dashboard/distribute/storages': 'storages',
  '/dashboard/distribute/softwares': 'softwares',
  '/dashboard/distribute/announcements': 'announcements',
  '/dashboard/telemetry': 'telemetry',
  '/dashboard/store/manage': 'manageStore',
  '/dashboard/store/my-apps': 'myApps',
  '/dashboard/store': 'store',
  '/dashboard': 'overview',
}

const currentPageTitle = computed(() => {
  for (const [path, key] of Object.entries(pageTitleKeys)) {
    if (route.path.startsWith(path)) return t(`dashboard.titles.${key}`)
  }
  return t('dashboard.titles.overview')
})

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>

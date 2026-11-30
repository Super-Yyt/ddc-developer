<template>
  <div class="space-y-6">
    <!-- 欢迎横幅 -->
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-bold tracking-tight">
        {{ greeting }}，{{ authStore.user?.nickname || authStore.user?.username || t('dashboard.overview.developer') }}
      </h1>
      <p class="text-muted-foreground text-sm">{{ greetingText }}</p>
    </div>

    <!-- 统计卡片 -->
    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card v-for="stat in dashStats" :key="stat.title">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ stat.title }}</CardTitle>
          <component :is="stat.icon" class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stat.value }}</div>
          <p class="text-xs text-muted-foreground mt-1">{{ stat.description }}</p>
        </CardContent>
      </Card>
    </div>

    <div class="grid gap-6 lg:grid-cols-7">
      <!-- 我的应用 -->
      <Card class="lg:col-span-4">
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{{ t('dashboard.overview.myApps') }}</CardTitle>
            <CardDescription class="mt-1">{{ t('dashboard.overview.myAppsDescription') }}</CardDescription>
          </div>
          <Button size="sm" @click="$router.push('/dashboard/store/my-apps')">
            {{ t('dashboard.overview.manageApps') }}
          </Button>
        </CardHeader>
        <CardContent>
          <div v-if="appsLoading" class="flex justify-center py-8"><Loader2 class="h-6 w-6 animate-spin text-muted-foreground" /></div>
          <div v-else-if="myAppsError" class="text-center py-8">
            <p class="text-sm text-destructive">{{ t('common.loadFailed') }}</p>
            <Button size="sm" variant="outline" class="mt-3" @click="loadMyApps">{{ t('common.refresh') }}</Button>
          </div>
          <div v-else-if="myApps.length === 0" class="text-center py-8">
            <Package class="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p class="text-sm text-muted-foreground">{{ t('dashboard.overview.noApps') }}</p>
            <Button size="sm" variant="outline" class="mt-3" @click="$router.push('/dashboard/store/my-apps')">{{ t('dashboard.overview.createFirstApp') }}</Button>
          </div>
          <div v-else class="space-y-3">
            <div v-for="app in myApps.slice(0, 5)" :key="app.id" class="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors cursor-pointer" @click="$router.push(`/store/${app.id}`)">
              <img v-if="app.icon_url" :src="app.icon_url" class="h-10 w-10 rounded-lg object-cover" alt="" />
              <div v-else class="h-10 w-10 rounded-lg bg-muted flex items-center justify-center"><Package class="h-5 w-5 text-muted-foreground" /></div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">{{ app.name }}</p>
                <p class="text-xs text-muted-foreground">v{{ app.current_version || '-' }} · {{ t('dashboard.overview.downloads', { count: formatNumber(app.download_count) }) }}</p>
              </div>
              <Badge :variant="statusVariant(app.status)" class="text-xs shrink-0">{{ statusName(app.status) }}</Badge>
            </div>
            <p v-if="myApps.length > 5" class="text-xs text-muted-foreground text-center pt-2">
              {{ t('dashboard.overview.moreApps', { count: myApps.length - 5 }) }}<router-link to="/dashboard/store/my-apps" class="text-primary hover:underline">{{ t('dashboard.overview.viewAll') }}</router-link>
            </p>
          </div>
        </CardContent>
      </Card>

      <!-- 快捷入口 -->
      <Card class="lg:col-span-3">
        <CardHeader>
          <CardTitle>{{ t('dashboard.overview.shortcuts') }}</CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          <Button variant="outline" class="w-full justify-start h-auto py-3 gap-3" @click="$router.push('/dashboard/store/my-apps')">
            <div class="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center"><Plus class="h-4 w-4 text-primary" /></div>
            <div class="text-left"><div class="text-sm font-medium">{{ t('dashboard.overview.publishApp') }}</div><div class="text-xs text-muted-foreground">{{ t('dashboard.overview.publishAppDescription') }}</div></div>
          </Button>
          <Button variant="outline" class="w-full justify-start h-auto py-3 gap-3" @click="$router.push('/dashboard/distribute/softwares')">
            <div class="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center"><Send class="h-4 w-4 text-blue-500" /></div>
            <div class="text-left"><div class="text-sm font-medium">{{ t('dashboard.overview.distribution') }}</div><div class="text-xs text-muted-foreground">{{ t('dashboard.overview.distributionDescription') }}</div></div>
          </Button>
          <Button variant="outline" class="w-full justify-start h-auto py-3 gap-3" @click="$router.push('/dashboard/store/manage')" v-if="authStore.user?.is_staff">
            <div class="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center"><ShieldCheck class="h-4 w-4 text-orange-500" /></div>
            <div class="text-left"><div class="text-sm font-medium">{{ t('dashboard.overview.reviewApps') }}</div><div class="text-xs text-muted-foreground">{{ t('dashboard.overview.reviewAppsDescription') }}</div></div>
          </Button>
          <Button variant="outline" class="w-full justify-start h-auto py-3 gap-3" @click="$router.push('/profile')">
            <div class="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center"><UserCog class="h-4 w-4 text-green-500" /></div>
            <div class="text-left"><div class="text-sm font-medium">{{ t('dashboard.overview.profileSettings') }}</div><div class="text-xs text-muted-foreground">{{ t('dashboard.overview.profileSettingsDescription') }}</div></div>
          </Button>
        </CardContent>
      </Card>
    </div>

    <!-- 平台精选 -->
    <Card>
      <CardHeader class="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{{ t('dashboard.overview.featured') }}</CardTitle>
          <CardDescription class="mt-1">{{ t('dashboard.overview.featuredDescription') }}</CardDescription>
        </div>
        <Button size="sm" variant="outline" @click="$router.push('/dashboard/store')">{{ t('dashboard.overview.browseStore') }}</Button>
      </CardHeader>
      <CardContent>
        <div v-if="featuredLoading" class="flex justify-center py-8"><Loader2 class="h-6 w-6 animate-spin text-muted-foreground" /></div>
        <div v-else-if="featuredApps.length === 0" class="text-center py-8 text-sm text-muted-foreground">{{ t('dashboard.overview.noFeaturedApps') }}</div>
        <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="app in featuredApps.slice(0, 6)" :key="app.id" class="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors cursor-pointer" @click="$router.push(`/store/${app.id}`)">
            <img v-if="app.icon_url" :src="app.icon_url" class="h-10 w-10 rounded-lg object-cover" alt="" />
            <div v-else class="h-10 w-10 rounded-lg bg-muted flex items-center justify-center"><Package class="h-5 w-5 text-muted-foreground" /></div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium truncate">{{ app.name }}</p>
              <p class="text-xs text-muted-foreground">{{ app.developer_name }} · {{ t('dashboard.overview.downloadCount', { count: formatNumber(app.download_count) }) }}</p>
            </div>
            <div class="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <Star class="h-3 w-3 fill-yellow-400 text-yellow-400" />
              {{ app.rating_average || '-' }}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { storeApi, type StoreApp } from '@/api/store'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Package, Plus, Send, ShieldCheck, UserCog, Star, Loader2,
  Code2, Download, MessageSquare, Users,
} from 'lucide-vue-next'

const authStore = useAuthStore()
const { t } = useI18n()

// 问候语
function timePeriod() {
  const hour = new Date().getHours()
  if (hour < 6) return 'late'
  if (hour < 12) return 'morning'
  if (hour < 14) return 'noon'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

const greeting = computed(() => t(`dashboard.overview.greetings.${timePeriod()}`))
const greetingText = computed(() => t(`dashboard.overview.greetingTexts.${timePeriod()}`))

// 真实数据
const myApps = ref<StoreApp[]>([])
const featuredApps = ref<StoreApp[]>([])
const appsLoading = ref(true)
const myAppsError = ref(false)
const featuredLoading = ref(true)

const dashStats = computed(() => [
  { title: t('dashboard.overview.stats.myApps'), value: myApps.value.length, description: t('dashboard.overview.stats.myAppsDescription'), icon: Code2 },
  { title: t('dashboard.overview.stats.downloads'), value: formatNumber(myApps.value.reduce((s, a) => s + (a.download_count || 0), 0)), description: t('dashboard.overview.stats.downloadsDescription'), icon: Download },
  { title: t('dashboard.overview.stats.reviews'), value: myApps.value.reduce((s, a) => s + (a.review_count || 0), 0), description: t('dashboard.overview.stats.reviewsDescription'), icon: MessageSquare },
  { title: t('dashboard.overview.stats.platformApps'), value: '-', description: t('dashboard.overview.stats.platformAppsDescription'), icon: Users },
])

function statusName(status: string) {
  const key = `dashboard.overview.statuses.${status}`
  const translated = t(key)
  return translated === key ? status : translated
}
function statusVariant(s: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = { draft: 'secondary', pending: 'default', published: 'default', rejected: 'destructive', removed: 'secondary' }
  return variants[s] || 'secondary'
}
function formatNumber(n: number) {
  if (!n) return '0'
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return String(n)
}

async function loadMyApps() {
  appsLoading.value = true
  myAppsError.value = false
  try {
    const res = await storeApi.myApps()
    myApps.value = res.data
  } catch {
    myAppsError.value = true
  } finally {
    appsLoading.value = false
  }
}

onMounted(async () => {
  const promises: Promise<any>[] = []
  if (authStore.isAuthenticated) {
    promises.push(loadMyApps())
  }
  promises.push(
    storeApi.featured().then(res => { featuredApps.value = res.data; featuredLoading.value = false }).catch((e) => { console.error('featured error:', e); featuredLoading.value = false })
  )
  await Promise.allSettled(promises)
})
</script>

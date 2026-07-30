<template>
  <div class="space-y-12">
    <!-- Hero 区域 -->
    <div class="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-primary/10 p-8 md:p-12 lg:p-16">
      <div class="relative z-10 max-w-2xl">
        <h1 class="text-3xl md:text-4xl font-bold tracking-tight leading-tight">
          {{ t('home.headline') }}
          <span class="text-primary">{{ t('home.headlineAccent') }}</span>
        </h1>
        <p class="mt-4 text-lg text-muted-foreground leading-relaxed">
          {{ t('home.description') }}
        </p>
        <div class="flex flex-wrap gap-3 mt-8">
          <template v-if="authStore.isAuthenticated">
            <Button size="lg" @click="$router.push('/dashboard')">
              <LayoutDashboard class="mr-2 h-4 w-4" />{{ t('home.enterDashboard') }}
            </Button>
            <Button size="lg" variant="outline" @click="$router.push('/store')">
              <Store class="mr-2 h-4 w-4" />{{ t('home.browseStore') }}
            </Button>
          </template>
          <template v-else>
            <Button size="lg" @click="$router.push('/login')">
              <LogIn class="mr-2 h-4 w-4" />{{ t('home.getStarted') }}
            </Button>
            <Button size="lg" variant="outline" as-child>
              <router-link to="/store">{{ t('home.browseApps') }}</router-link>
            </Button>
          </template>
        </div>
      </div>
      <!-- 装饰元素 -->
      <div class="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div class="absolute bottom-0 right-1/4 w-32 h-32 bg-primary/5 rounded-full translate-y-1/2" />
    </div>

    <!-- 核心能力 -->
    <div>
      <h2 class="text-xl font-semibold mb-6">{{ t('home.capabilities') }}</h2>
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="feature in features" :key="feature.title" class="group rounded-xl border bg-card p-5 transition-all hover:shadow-md hover:border-primary/30">
          <div class="flex items-start gap-4">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <component :is="feature.icon" class="h-5 w-5" />
            </div>
            <div>
              <h3 class="font-medium">{{ feature.title }}</h3>
              <p class="mt-1 text-sm text-muted-foreground leading-relaxed">{{ feature.description }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 平台数据 -->
    <div v-if="storeStats" class="rounded-xl border bg-card p-6">
      <h2 class="text-lg font-semibold mb-4">{{ t('home.overview') }}</h2>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="text-center p-4 rounded-lg bg-muted/50">
          <div class="text-2xl font-bold text-primary">{{ storeStats.app_count || 0 }}</div>
          <div class="text-xs text-muted-foreground mt-1">{{ t('home.appCount') }}</div>
        </div>
        <div class="text-center p-4 rounded-lg bg-muted/50">
          <div class="text-2xl font-bold text-primary">{{ storeStats.category_count || 0 }}</div>
          <div class="text-xs text-muted-foreground mt-1">应用分类</div>
        </div>
        <div class="text-center p-4 rounded-lg bg-muted/50">
          <div class="text-2xl font-bold text-primary">{{ storeStats.review_count || 0 }}</div>
          <div class="text-xs text-muted-foreground mt-1">{{ t('home.reviewCount') }}</div>
        </div>
        <div class="text-center p-4 rounded-lg bg-muted/50">
          <div class="text-2xl font-bold text-primary">{{ storeStats.developer_count || 0 }}</div>
          <div class="text-xs text-muted-foreground mt-1">注册开发者</div>
        </div>
      </div>
    </div>

    <!-- 底部 -->
    <div class="text-center text-sm text-muted-foreground">
      <p>基于 Django REST Framework + Vue 3 + shadcn/ui 构建</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { storeApi } from '@/api/store'
import { Button } from '@/components/ui/button'
import {
  LogIn, LayoutDashboard, Store,
  Package, Send, MessageSquare, Users, Shield,
} from 'lucide-vue-next'

const authStore = useAuthStore()
const { t } = useI18n()
const storeStats = ref<any>(null)

const features = computed(() => [
  { icon: Package, title: t('home.features.distributionTitle'), description: t('home.features.distributionDescription') },
  { icon: Send, title: t('home.features.updateTitle'), description: t('home.features.updateDescription') },
  { icon: Store, title: t('home.features.storeTitle'), description: t('home.features.storeDescription') },
  { icon: MessageSquare, title: t('home.features.feedbackTitle'), description: t('home.features.feedbackDescription') },
  { icon: Shield, title: t('home.features.reviewTitle'), description: t('home.features.reviewDescription') },
  { icon: Users, title: t('home.features.ssoTitle'), description: t('home.features.ssoDescription') },
])

onMounted(async () => {
  try {
    const res = await storeApi.stats()
    storeStats.value = res.data
  } catch { /* 静默失败 */ }
})
</script>

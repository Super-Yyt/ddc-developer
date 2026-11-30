<template>
  <div class="min-h-[calc(100vh-7rem)] lg:grid lg:grid-cols-[260px_1fr] lg:gap-6">
    <aside class="mb-5 rounded-xl border bg-card p-3 lg:mb-0">
      <div class="mb-4 flex items-center gap-3 px-3 py-2"><div class="rounded-lg bg-primary p-2 text-primary-foreground"><ShieldCheck class="h-5 w-5" /></div><div><p class="font-semibold">{{ t('admin.title') }}</p><p class="text-xs text-muted-foreground">{{ t('admin.console') }}</p></div></div>
      <nav class="max-h-[calc(100vh-13rem)] space-y-4 overflow-y-auto pr-1">
        <div v-for="group in navigation" :key="group.label"><p class="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ group.label }}</p><RouterLink v-for="item in group.items" :key="item.to" :to="item.to" class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" exact-active-class="bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"><component :is="item.icon" class="h-4 w-4" />{{ item.label }}</RouterLink></div>
      </nav>
      <div class="mt-5 border-t px-3 pt-4 text-xs text-muted-foreground"><p>{{ authStore.user?.nickname || authStore.user?.username }}</p><p class="mt-1">{{ authStore.user?.email }}</p></div>
    </aside>
    <main class="min-w-0"><RouterView /></main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { Activity, Bell, Boxes, CloudCog, Database, FolderTree, KeyRound, LayoutDashboard, MessageSquare, PackageOpen, RadioTower, ShieldCheck, Tags, Ticket, Users } from 'lucide-vue-next'
const authStore = useAuthStore()
const { t } = useI18n()
const navigation = computed(() => [
  { label: t('admin.groups.overview'), items: [{ to: '/admin-panel', label: t('admin.navigation.overview'), icon: LayoutDashboard }, { to: '/admin-panel/operations', label: t('admin.navigation.operations'), icon: Activity }] },
  { label: t('admin.groups.accounts'), items: [{ to: '/admin-panel/users', label: t('admin.navigation.users'), icon: Users }, { to: '/admin-panel/content', label: t('admin.navigation.content'), icon: ShieldCheck }, { to: '/admin-panel/resources/store-reviews', label: t('admin.navigation.storeReviews'), icon: MessageSquare }, { to: '/admin-panel/resources/game-reviews', label: t('admin.navigation.gameReviews'), icon: MessageSquare }, { to: '/admin-panel/resources/store-feedbacks', label: t('admin.navigation.storeFeedbacks'), icon: Ticket }, { to: '/admin-panel/resources/game-issues', label: t('admin.navigation.gameIssues'), icon: Ticket }] },
  { label: t('admin.groups.distribution'), items: [{ to: '/admin-panel/softwares', label: t('admin.navigation.softwares'), icon: Boxes }, { to: '/admin-panel/resources/channels', label: t('admin.navigation.channels'), icon: RadioTower }, { to: '/admin-panel/resources/versions', label: t('admin.navigation.versions'), icon: PackageOpen }, { to: '/admin-panel/resources/storages', label: t('admin.navigation.storages'), icon: Database }, { to: '/admin-panel/resources/beta-invites', label: t('admin.navigation.betaInvites'), icon: Ticket }, { to: '/admin-panel/resources/beta-sessions', label: t('admin.navigation.betaSessions'), icon: KeyRound }] },
  { label: t('admin.groups.categories'), items: [{ to: '/admin-panel/resources/store-categories', label: t('admin.navigation.storeCategories'), icon: FolderTree }, { to: '/admin-panel/resources/game-categories', label: t('admin.navigation.gameCategories'), icon: Tags }, { to: '/admin-panel/resources/announcements', label: t('admin.navigation.announcements'), icon: Bell }, { to: '/admin-panel/resources/telemetry-issues', label: t('admin.navigation.telemetryIssues'), icon: Activity }, { to: '/admin-panel/resources/configs', label: t('admin.navigation.configs'), icon: CloudCog }, { to: '/admin-panel/resources/oauth-apps', label: t('admin.navigation.oauthApps'), icon: KeyRound }] },
])
</script>

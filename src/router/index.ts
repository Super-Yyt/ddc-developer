import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { guest: true } },
    { path: '/callback', name: 'callback', component: () => import('@/views/CallbackView.vue') },
    { path: '/gitea/callback', name: 'gitea-callback', component: () => import('@/views/GiteaCallbackView.vue') },
    { path: '/github/callback', name: 'github-callback', component: () => import('@/views/GithubCallbackView.vue') },
    {
      path: '/admin-panel',
      component: () => import('@/views/admin/AdminLayout.vue'),
      meta: { requiresAuth: true, requiresStaff: true },
      children: [
        { path: '', name: 'admin-overview', component: () => import('@/views/admin/AdminOverviewView.vue') },
        { path: 'users', name: 'admin-users', component: () => import('@/views/admin/AdminUsersView.vue') },
        { path: 'softwares', name: 'admin-softwares', component: () => import('@/views/admin/AdminSoftwaresView.vue') },
        { path: 'content', name: 'admin-content', component: () => import('@/views/admin/AdminContentView.vue') },
        { path: 'operations', name: 'admin-operations', component: () => import('@/views/admin/AdminOperationsView.vue') },
        { path: 'resources/:resource', name: 'admin-resources', component: () => import('@/views/admin/AdminResourcesView.vue') },
      ],
    },
    {
      path: '/dashboard',
      component: () => import('@/views/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
        { path: 'dynamic', name: 'dynamic', component: () => import('@/views/DynamicView.vue') },
        { path: 'osgames', name: 'osgames', redirect: { name: 'osgames-games' } },
        { path: 'oauth2/applications', name: 'oauth2-applications', component: () => import('@/views/oauth2/ApplicationListView.vue') },
        // 分发模块
        { path: 'distribute/storages', name: 'storages', component: () => import('@/views/distribute/StorageListView.vue') },
        { path: 'distribute/storages/:id', name: 'storage-detail', component: () => import('@/views/distribute/StorageDetailView.vue') },
        { path: 'distribute/softwares', name: 'softwares', component: () => import('@/views/distribute/SoftwareListView.vue') },
        { path: 'distribute/softwares/:id', name: 'software-detail', component: () => import('@/views/distribute/SoftwareDetailView.vue') },
        { path: 'distribute/softwares/:id/versions', name: 'versions', component: () => import('@/views/distribute/VersionListView.vue') },
        { path: 'distribute/announcements', name: 'distribute-announcements', component: () => import('@/views/distribute/AnnouncementListView.vue') },
        // 遥测模块
        { path: 'telemetry', name: 'telemetry', component: () => import('@/views/telemetry/TelemetryListView.vue') },
        { path: 'telemetry/widgets', name: 'telemetry-widgets', component: () => import('@/views/telemetry/WidgetDashboardView.vue') },
        { path: 'telemetry/widgets-editor/:id?', name: 'telemetry-widget-editor', component: () => import('@/views/telemetry/WidgetEditorView.vue') },
        // 云配置模块
        { path: 'config', name: 'config', component: () => import('@/views/config/ConfigListView.vue') },
        // 商店模块
        { path: 'store', name: 'store', component: () => import('@/views/store/StoreBrowseView.vue') },
        { path: 'store/my-apps', name: 'store-my-apps', component: () => import('@/views/store/StoreMyAppsView.vue') },
        { path: 'store/manage', name: 'store-manage', component: () => import('@/views/store/StoreReviewView.vue'), meta: { requiresStaff: true } },
        { path: 'store/feedback/:id', name: 'store-feedback-detail', component: () => import('@/views/store/StoreFeedbackDetailView.vue') },
        { path: 'store/feedback/:id/issue/:issueId', name: 'store-feedback-issue', component: () => import('@/views/store/StoreFeedbackIssueView.vue') },
        // OSGames
        { path: 'osgames/games', name: 'osgames-games', component: () => import('@/views/osgames/OSGamesListView.vue') },
        { path: 'osgames/games/create', name: 'osgames-game-create', component: () => import('@/views/osgames/OSGamesFormView.vue') },
        { path: 'osgames/games/:id/edit', name: 'osgames-game-edit', component: () => import('@/views/osgames/OSGamesFormView.vue') },
        { path: 'osgames/manage', name: 'osgames-manage', component: () => import('@/views/osgames/OSGamesManageView.vue') },
        { path: 'osgames/categories', name: 'osgames-categories', component: () => import('@/views/osgames/OSGamesCategoryView.vue') },
        // 通知中心
        { path: 'notifications', name: 'notifications', component: () => import('@/views/NotificationCenterView.vue') },
      ],
    },
    // 商店浏览（公开页面）
    { path: '/store', name: 'store-public', component: () => import('@/views/store/StoreBrowseView.vue') },
    // 商店详情（公开页面）
    { path: '/store/:id', name: 'store-detail', component: () => import('@/views/store/StoreDetailView.vue') },
    { path: '/profile', name: 'profile', component: () => import('@/views/ProfileView.vue'), meta: { requiresAuth: true } },
    { path: '/beta/redeem', name: 'beta-redeem', component: () => import('@/views/distribute/BetaRedeemView.vue'), meta: { requiresAuth: true } },
    { path: '/beta-store', name: 'beta-store', component: () => import('@/views/distribute/BetaStoreView.vue') },
    // 404 兜底
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()
  // init 失败（网络错误 / token 失效且刷新失败）不应让导航抛错白屏：清 token 并带 redirect 去登录页
  try {
    await authStore.init()
  } catch {
    authStore.clearTokens()
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }
  if (to.meta.requiresAuth && !authStore.isAuthenticated) { next({ path: '/login', query: { redirect: to.fullPath } }); return }
  if (to.meta.requiresStaff && !authStore.user?.is_staff) { next('/dashboard'); return }
  if (to.meta.guest && authStore.isAuthenticated) { next('/dashboard'); return }
  next()
})

export default router
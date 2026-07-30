<template>
  <div class="min-h-screen flex items-center justify-center">
    <div class="text-center">
      <Loader2 class="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
      <p class="text-muted-foreground">{{ t('auth.giteaProcessing') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Loader2 } from 'lucide-vue-next'
import { giteaApi } from '@/api/gitea'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

onMounted(async () => {
  const code = route.query.code as string
  const state = route.query.state as string
  const error = route.query.error as string

  if (error) {
    alert('Gitea 授权失败: ' + error)
    router.push('/profile')
    return
  }

  if (!code || !state) {
    alert('授权参数缺失')
    router.push('/profile')
    return
  }

  // 验证 state 防止 CSRF
  const savedState = localStorage.getItem('gitea_oauth_state')
  if (savedState && savedState !== state) {
    alert('State 验证失败，请重试')
    router.push('/profile')
    return
  }
  // 清除已使用的 state
  localStorage.removeItem('gitea_oauth_state')

  try {
    // 调用后端完成绑定
    await giteaApi.callback(code, state)
    alert(t('auth.giteaBound'))
    router.push('/profile')
  } catch (e: any) {
    const msg = e.response?.data?.error || e.message || t('auth.bindFailed')
    alert(t('auth.giteaBindFailed', { error: msg }))
    router.push('/profile')
  }
})
</script>

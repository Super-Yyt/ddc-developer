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
  // 与 GithubCallbackView 相同模式：结果通过 /profile?gitea=success|error&msg=.. 交给个人中心展示
  const finish = (query: Record<string, string>) => router.replace({ path: '/profile', query })

  const code = route.query.code as string | undefined
  const state = route.query.state as string | undefined
  const error = route.query.error as string | undefined

  if (error) {
    await finish({ gitea: 'error', msg: t('auth.giteaFailed', { error }) })
    return
  }

  if (!code || !state) {
    await finish({ gitea: 'error', msg: t('auth.missingParameters') })
    return
  }

  // 验证 state 防止 CSRF（失败关闭：本地没有保存的 state 同样视为失败）
  const savedState = localStorage.getItem('gitea_oauth_state')
  if (!savedState || savedState !== state) {
    await finish({ gitea: 'error', msg: t('auth.stateFailed') })
    return
  }
  // 清除已使用的 state
  localStorage.removeItem('gitea_oauth_state')

  try {
    // 调用后端完成绑定
    await giteaApi.callback(code, state)
    await finish({ gitea: 'success' })
  } catch (e: any) {
    const msg = e.response?.data?.error || e.message || t('auth.bindFailed')
    await finish({ gitea: 'error', msg: String(msg) })
  }
})
</script>

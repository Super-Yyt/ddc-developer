<template>
  <div class="min-h-screen flex items-center justify-center">
    <div class="text-center">
      <Loader2 class="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
      <p class="text-muted-foreground">正在完成 GitHub 绑定…</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Loader2 } from 'lucide-vue-next'
import { githubApi } from '@/api/github'

const route = useRoute()
const router = useRouter()

/**
 * GitHub 授权后 302 到这里（?code=..&state=.. 或 ?error=..）。
 * 302 落地时浏览器不会带 Authorization 头，后端无法在这一步认证用户，
 * 所以由本页带 token 调 POST /api/github/bind/ 完成绑定，
 * 结果再通过 /profile?github=success|error&msg=.. 交给个人中心展示。
 */
onMounted(async () => {
  const finish = (query: Record<string, string>) => router.replace({ path: '/profile', query })

  const error = route.query.error as string | undefined
  if (error) {
    const desc = route.query.error_description as string | undefined
    await finish({ github: 'error', msg: desc ? `${error}: ${desc}` : error })
    return
  }

  const code = route.query.code as string | undefined
  const state = route.query.state as string | undefined
  if (!code || !state) {
    await finish({ github: 'error', msg: '缺少授权参数，请重新发起绑定' })
    return
  }

  try {
    await githubApi.bind(code, state)
    await finish({ github: 'success' })
  } catch (e: any) {
    const msg = e.response?.data?.error || e.message || '绑定失败'
    await finish({ github: 'error', msg: String(msg) })
  }
})
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6">
    <div class="space-y-2">
      <h1 class="text-3xl font-bold tracking-tight">内测商店</h1>
      <p class="text-muted-foreground">使用受邀邮箱验证码或邀请链接访问你的内测版本。</p>
    </div>

    <Card v-if="!authorized" class="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>{{ t('beta.verifyTitle') }}</CardTitle>
        <CardDescription>{{ t('beta.verifyDescription') }}</CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div class="space-y-2"><Label>邮箱</Label><Input v-model="email" type="email" placeholder="name@example.com" /></div>
        <div v-if="codeSent" class="space-y-2"><Label>邮件验证码</Label><Input v-model="verificationCode" inputmode="numeric" maxlength="6" placeholder="6 位验证码" /></div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <Button v-if="!codeSent" class="w-full" :disabled="loading || !email" @click="requestCode"><Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />发送验证码</Button>
        <template v-else>
          <Button class="w-full" :disabled="loading || verificationCode.length !== 6" @click="verifyCode"><Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />进入内测商店</Button>
          <Button variant="outline" class="w-full" :disabled="loading || resendCountdown > 0" @click="requestCode">
            {{ resendCountdown > 0 ? `重新发送（${resendCountdown}s）` : '重新发送验证码' }}
          </Button>
        </template>
      </CardContent>
    </Card>

    <div v-else class="space-y-4">
      <div class="flex items-center justify-between">
        <p class="text-sm text-muted-foreground">仅显示当前邮箱获邀的已发布内测内容</p>
        <Button variant="outline" size="sm" @click="logout">退出内测商店</Button>
      </div>
      <div v-if="loading" class="flex justify-center py-16"><Loader2 class="h-8 w-8 animate-spin text-primary" /></div>
      <div v-else-if="channels.length === 0" class="rounded-lg border py-16 text-center text-muted-foreground">{{ t('beta.empty') }}</div>
      <div v-else class="grid gap-5 md:grid-cols-2">
        <Card v-for="channel in channels" :key="channel.id">
          <CardHeader>
            <div class="flex items-start gap-3">
              <img v-if="channel.software_icon_url" :src="channel.software_icon_url" class="h-12 w-12 rounded-lg object-cover" />
              <div><CardTitle>{{ channel.software_name }}</CardTitle><CardDescription>{{ channel.name }} · {{ channel.software_description }}</CardDescription></div>
            </div>
          </CardHeader>
          <CardContent v-if="channel.latest_version" class="space-y-4">
            <div class="rounded-md border bg-muted/30 p-3">
              <p class="font-medium">{{ channel.latest_version.title }}</p>
              <p class="text-sm text-muted-foreground">v{{ channel.latest_version.version }} · {{ formatDate(channel.latest_version.published_at) }}</p>
              <p class="mt-2 whitespace-pre-wrap text-sm">{{ channel.latest_version.release_notes }}</p>
            </div>
            <div v-if="channel.latest_version.assets.length" class="space-y-2">
              <Button v-for="asset in channel.latest_version.assets" :key="asset.id" variant="outline" class="w-full justify-between" :disabled="downloadingId !== null" @click="download(channel.latest_version!.id, asset.id)">
                <span><Loader2 v-if="downloadingId === downloadKey(channel.latest_version!.id, asset.id)" class="mr-2 h-4 w-4 animate-spin" />{{ asset.os }} {{ asset.arch }}</span><span>{{ formatSize(asset.file_size) }}</span>
              </Button>
            </div>
            <Button v-else class="w-full" :disabled="downloadingId !== null" @click="download(channel.latest_version.id)">
              <Loader2 v-if="downloadingId === downloadKey(channel.latest_version.id)" class="mr-2 h-4 w-4 animate-spin" />
              <Download v-else class="mr-2 h-4 w-4" />下载内测版本
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { betaStoreApi, type BetaStoreChannel } from '@/api/distribute'
import { Download, Loader2 } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const email = ref('')
const verificationCode = ref('')
const codeSent = ref(false)
const loading = ref(false)
const error = ref('')
const authorized = ref(Boolean(sessionStorage.getItem('beta_store_token')))
const channels = ref<BetaStoreChannel[]>([])
const resendCountdown = ref(0)
const downloadingId = ref<string | null>(null)
let resendTimer: ReturnType<typeof setInterval> | null = null

function startResendCountdown() {
  resendCountdown.value = 60
  if (resendTimer) clearInterval(resendTimer)
  resendTimer = setInterval(() => {
    resendCountdown.value--
    if (resendCountdown.value <= 0 && resendTimer) {
      clearInterval(resendTimer)
      resendTimer = null
    }
  }, 1000)
}

function downloadKey(versionId: string, asset?: string) {
  return asset ? `${versionId}:${asset}` : versionId
}

function saveToken(token: string) {
  sessionStorage.setItem('beta_store_token', token)
  authorized.value = true
}

async function requestCode() {
  const trimmedEmail = email.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    error.value = '请输入有效的邮箱地址'
    return
  }
  loading.value = true
  error.value = ''
  try { await betaStoreApi.requestCode(trimmedEmail); codeSent.value = true; startResendCountdown() }
  catch (requestError: any) { error.value = requestError.response?.data?.detail || '验证码发送失败' }
  finally { loading.value = false }
}

async function verifyCode() {
  loading.value = true
  error.value = ''
  try { const response = await betaStoreApi.verifyCode(email.value.trim(), verificationCode.value.trim()); saveToken(response.data.token); await loadStore() }
  catch (requestError: any) { error.value = requestError.response?.data?.detail || '验证码验证失败' }
  finally { loading.value = false }
}

async function accessByInvite(code: string) {
  loading.value = true
  error.value = ''
  try { const response = await betaStoreApi.accessByInvite(code); saveToken(response.data.token); await router.replace('/beta-store'); await loadStore() }
  catch (requestError: any) {
    // 兑换失败：清除残留的旧 token 并切回未授权态，否则错误只会被渲染在隐藏的卡片里
    logout(false)
    error.value = requestError.response?.data?.detail || t('beta.invalidInvite')
  }
  finally { loading.value = false }
}

async function loadStore() {
  loading.value = true
  error.value = ''
  try {
    const response = await betaStoreApi.list()
    channels.value = response.data
  } catch (requestError: any) {
    const message = requestError.response?.data?.detail || requestError.message || '内测商店加载失败'
    logout(false)
    error.value = message
  } finally {
    loading.value = false
  }
}

async function download(versionId: string, asset?: string) {
  if (downloadingId.value) return
  const key = downloadKey(versionId, asset)
  downloadingId.value = key
  try { const response = await betaStoreApi.download(versionId, asset); window.location.href = response.data.url }
  catch (requestError: any) { alert(requestError.response?.data?.detail || '下载失败') }
  finally { downloadingId.value = null }
}

function logout(clearError = true) {
  sessionStorage.removeItem('beta_store_token')
  authorized.value = false
  channels.value = []
  if (clearError) error.value = ''
}

function formatDate(value: string) { return value ? new Date(value).toLocaleDateString(locale.value) : '-' }
function formatSize(value: number) { return value ? `${(value / 1024 / 1024).toFixed(1)} MB` : t('common.unknownSize') }

onMounted(async () => {
  const inviteCode = String(route.query.code || '')
  if (inviteCode) await accessByInvite(inviteCode)
  else if (authorized.value) await loadStore()
})

onUnmounted(() => {
  if (resendTimer) {
    clearInterval(resendTimer)
    resendTimer = null
  }
})
</script>

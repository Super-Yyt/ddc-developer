<template>
  <div class="flex min-h-[calc(100vh-8rem)] items-center justify-center">
    <Card class="w-full max-w-md">
      <CardContent class="pt-6">
        <div v-if="isLoading" class="text-center py-8">
          <Loader2 class="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
          <p class="text-muted-foreground">{{ t('auth.processing') }}</p>
        </div>
        <div v-else-if="error" class="text-center py-8">
          <div class="flex justify-center mb-4">
            <div class="p-3 rounded-full bg-destructive/10">
              <AlertCircle class="h-8 w-8 text-destructive" />
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">{{ t('auth.failed') }}</h3>
          <p class="text-muted-foreground mb-4">{{ error }}</p>
          <Button @click="$router.push('/login')">{{ t('auth.backLogin') }}</Button>
        </div>
        <div v-else class="text-center py-8">
          <div class="flex justify-center mb-4">
            <div class="p-3 rounded-full bg-primary/10">
              <CheckCircle class="h-8 w-8 text-primary" />
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">{{ t('auth.success') }}</h3>
          <p class="text-muted-foreground">{{ t('auth.redirectingAfterSuccess') }}</p>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, AlertCircle, CheckCircle } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()
const isLoading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const accessToken = route.query.access_token as string
    const refreshToken = route.query.refresh_token as string
    if (!accessToken || !refreshToken) { error.value = t('auth.invalidCredentials'); isLoading.value = false; return }
    authStore.setTokens({ access_token: accessToken, refresh_token: refreshToken })
    await authStore.fetchUser()
    router.push('/dashboard')
  } catch (err: any) { error.value = err.message || t('auth.processError'); isLoading.value = false }
})
</script>

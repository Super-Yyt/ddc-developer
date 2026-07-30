<template>
  <div class="mx-auto flex min-h-[70vh] max-w-lg items-center px-4">
    <Card class="w-full">
      <CardHeader>
        <CardTitle>{{ t('beta.redeemTitle') }}</CardTitle>
        <CardDescription>{{ t('beta.redeemDescription') }}</CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="loading" class="flex justify-center py-8"><Loader2 class="h-8 w-8 animate-spin text-primary" /></div>
        <div v-else-if="error" class="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{{ error }}</div>
        <div v-else-if="tester" class="space-y-3">
          <div class="rounded-md border bg-muted/30 p-4">
            <p class="font-medium">{{ t('beta.joined') }}</p>
            <p class="mt-1 text-sm text-muted-foreground">{{ t('beta.account', { username: tester.username, email: tester.email }) }}</p>
          </div>
          <Button class="w-full" @click="router.push('/dashboard/distribute/softwares')">{{ t('beta.backDistribution') }}</Button>
        </div>
        <Button v-else class="w-full" :disabled="!code" @click="redeem">{{ t('beta.accept') }}</Button>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { channelApi, type BetaTester } from '@/api/distribute'
import { Loader2 } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const code = String(route.query.code || '')
const loading = ref(false)
const error = ref('')
const tester = ref<BetaTester | null>(null)

async function redeem() {
  loading.value = true
  error.value = ''
  try {
    const response = await channelApi.redeemInvite(code)
    tester.value = response.data
  } catch (requestError: any) {
    error.value = requestError.response?.data?.detail || t('beta.acceptFailed')
  } finally {
    loading.value = false
  }
}
</script>

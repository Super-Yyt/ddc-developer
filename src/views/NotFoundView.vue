<template>
  <div class="flex min-h-[calc(100vh-8rem)] items-center justify-center">
    <Card class="w-full max-w-md text-center">
      <CardHeader>
        <div class="flex justify-center mb-4">
          <div class="p-3 rounded-full bg-muted">
            <FileQuestion class="h-8 w-8 text-muted-foreground" />
          </div>
        </div>
        <CardTitle class="text-2xl">{{ t('notFound.title') }}</CardTitle>
        <CardDescription>{{ t('notFound.desc') }}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button class="w-full" @click="$router.push('/')">{{ t('notFound.back') }}</Button>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileQuestion } from 'lucide-vue-next'

const { t } = useI18n()
</script>

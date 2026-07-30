<template>
  <Select :model-value="locale" @update:model-value="changeLocale">
    <SelectTrigger class="h-9 w-[132px]" :aria-label="t('language.label')">
      <Languages class="mr-2 h-4 w-4" />
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="zh-CN">{{ t('language.zhCN') }}</SelectItem>
      <SelectItem value="en-US">{{ t('language.enUS') }}</SelectItem>
    </SelectContent>
  </Select>
</template>

<script setup lang="ts">
import { Languages } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { setLocale, type SupportedLocale } from '@/i18n'

const { locale, t } = useI18n()

function changeLocale(value: unknown) {
  if (value === 'zh-CN' || value === 'en-US') setLocale(value as SupportedLocale)
}
</script>

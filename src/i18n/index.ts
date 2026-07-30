import { createI18n } from 'vue-i18n'
import zhCN from '@/locales/zh-CN.json'
import enUS from '@/locales/en-US.json'

export const supportedLocales = ['zh-CN', 'en-US'] as const
export type SupportedLocale = typeof supportedLocales[number]

function getInitialLocale(): SupportedLocale {
  const savedLocale = localStorage.getItem('locale')
  if (supportedLocales.includes(savedLocale as SupportedLocale)) return savedLocale as SupportedLocale
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
}

export const i18n = createI18n({
  legacy: false,
  locale: getInitialLocale(),
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS,
  },
})

export function setLocale(locale: SupportedLocale) {
  i18n.global.locale.value = locale
  localStorage.setItem('locale', locale)
  document.documentElement.lang = locale
}

setLocale(i18n.global.locale.value)

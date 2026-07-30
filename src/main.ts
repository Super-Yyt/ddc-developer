import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/index.css'
import { useThemeStore } from './stores/theme'
import { i18n } from './i18n'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(i18n)

// 初始化主题
const themeStore = useThemeStore()
themeStore.initTheme()

app.mount('#app')

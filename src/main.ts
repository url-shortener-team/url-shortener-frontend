import './assets/main.css'

import ui from '@nuxt/ui/vue-plugin'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const queryClient = new QueryClient()
const pinia = createPinia()
const app = createApp(App)

app.use(pinia)

const auth = useAuthStore(pinia)
void auth.initialize()

app.use(router)
app.use(VueQueryPlugin, { queryClient })
app.use(ui)

app.mount('#app')

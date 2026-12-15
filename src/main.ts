import './assets/main.css'

import ui from '@nuxt/ui/vue-plugin'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import { setAuthRefreshHandler } from './api/client'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const queryClient = new QueryClient()
const pinia = createPinia()
const app = createApp(App)

app.use(pinia)

const auth = useAuthStore(pinia)
const loginRedirectState = { isRedirecting: false }

setAuthRefreshHandler({
  onRefreshFailed: () => {
    auth.expireSession()

    const currentRoute = router.currentRoute.value
    if (loginRedirectState.isRedirecting || currentRoute.name === 'login') {
      return
    }

    loginRedirectState.isRedirecting = true
    void router
      .replace({
        name: 'login',
        query: { redirect: currentRoute.fullPath },
      })
      .finally(() => {
        loginRedirectState.isRedirecting = false
      })
  },
  refresh: () => auth.refreshSession(),
})
void auth.initialize()

app.use(router)
app.use(VueQueryPlugin, { queryClient })
app.use(ui)

app.mount('#app')

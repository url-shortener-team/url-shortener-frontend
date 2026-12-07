import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Локальные адреса backend-сервисов. Порты уточняются у команд Auth и Link.
  const authProxyTarget = env.AUTH_PROXY_TARGET || 'http://localhost:8000'
  const linkProxyTarget = env.LINK_PROXY_TARGET || 'http://localhost:8001'

  return {
    plugins: [
      vue(),
      ui({
        icon: {
          clientBundle: {
            scan: true,
          },
        },
      }),
      vueDevTools(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api/v1/auth': {
          target: authProxyTarget,
          changeOrigin: true,
        },
        '/api/v1/api-keys': {
          target: authProxyTarget,
          changeOrigin: true,
        },
        '/api/v1/links': {
          target: linkProxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})

import ui from '@nuxt/ui/vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const authProxyTarget = env.AUTH_PROXY_TARGET || 'http://localhost:8000'
  const linkProxyTarget = env.LINK_PROXY_TARGET || 'http://localhost:8001'

  return {
    plugins: [
      vue(),
      ui({
        colorMode: false,
        icon: {
          clientBundle: {
            scan: true,
          },
        },
        ui: {
          colors: {
            neutral: 'slate',
            primary: 'blue',
          },
        },
      }),
      vueDevTools(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api/v1/api-keys': {
          changeOrigin: true,
          target: authProxyTarget,
        },
        '/api/v1/auth': {
          changeOrigin: true,
          target: authProxyTarget,
        },
        '/api/v1/links': {
          changeOrigin: true,
          target: linkProxyTarget,
        },
      },
    },
  }
})

import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    guestOnly?: boolean
    requiresAuth?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  {
    component: () => import('@/pages/HomePage.vue'),
    meta: { guestOnly: true, title: 'Главная' },
    name: 'home',
    path: '/',
  },
  {
    component: () => import('@/pages/LoginPage.vue'),
    meta: { guestOnly: true, title: 'Вход' },
    name: 'login',
    path: '/login',
  },
  {
    component: () => import('@/pages/RegisterPage.vue'),
    meta: { guestOnly: true, title: 'Регистрация' },
    name: 'register',
    path: '/register',
  },
  {
    component: () => import('@/pages/AuthCallbackPage.vue'),
    meta: { title: 'Вход через GitHub' },
    name: 'auth-callback',
    path: '/auth/callback',
  },
  {
    component: () => import('@/pages/LinksPage.vue'),
    meta: { requiresAuth: true, title: 'Ссылки' },
    name: 'links',
    path: '/links',
  },
  {
    component: () => import('@/pages/AnalyticsPage.vue'),
    meta: { requiresAuth: true, title: 'Аналитика ссылки' },
    name: 'link-analytics',
    path: '/links/:id/analytics',
  },
  {
    component: () => import('@/pages/ApiKeysPage.vue'),
    meta: { requiresAuth: true, title: 'API Keys' },
    name: 'api-keys',
    path: '/api-keys',
  },
  {
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: { title: 'Страница не найдена' },
    name: 'not-found',
    path: '/:pathMatch(.*)*',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  await auth.initialize()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'links' }
  }
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : 'URL Shortener'
  document.title = `${title} — URL Shortener`
})

export default router

import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    component: () => import('@/pages/HomePage.vue'),
    meta: { title: 'Главная' },
    name: 'home',
    path: '/',
  },
  {
    component: () => import('@/pages/LoginPage.vue'),
    meta: { title: 'Вход' },
    name: 'login',
    path: '/login',
  },
  {
    component: () => import('@/pages/RegisterPage.vue'),
    meta: { title: 'Регистрация' },
    name: 'register',
    path: '/register',
  },
  {
    component: () => import('@/pages/LinksPage.vue'),
    meta: { title: 'Ссылки' },
    name: 'links',
    path: '/links',
  },
  {
    component: () => import('@/pages/AnalyticsPage.vue'),
    meta: { title: 'Аналитика ссылки' },
    name: 'link-analytics',
    path: '/links/:id/analytics',
  },
  {
    component: () => import('@/pages/ApiKeysPage.vue'),
    meta: { title: 'API Keys' },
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

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : 'URL Shortener'
  document.title = `${title} — URL Shortener`
})

export default router

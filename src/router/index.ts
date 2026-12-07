import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: { name: 'links' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: { title: 'Вход' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/pages/RegisterPage.vue'),
    meta: { title: 'Регистрация' },
  },
  {
    path: '/links',
    name: 'links',
    component: () => import('@/pages/LinksPage.vue'),
    meta: { title: 'Ссылки' },
  },
  {
    path: '/links/:id/analytics',
    name: 'link-analytics',
    component: () => import('@/pages/AnalyticsPage.vue'),
    props: true,
    meta: { title: 'Аналитика ссылки' },
  },
  {
    path: '/api-keys',
    name: 'api-keys',
    component: () => import('@/pages/ApiKeysPage.vue'),
    meta: { title: 'API Keys' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: { title: 'Страница не найдена' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : 'Сокращатель ссылок'
  document.title = `${title} — Сокращатель ссылок`
})

export default router

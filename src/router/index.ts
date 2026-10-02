import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/login',
      redirect: '/',
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/literature',
      name: 'literature',
      component: () => import('../views/LiteratureView.vue'),
    },
    {
      path: '/reading-list',
      name: 'reading-list',
      component: () => import('../views/ReadingListView.vue'),
    },
  ],
})

export default router

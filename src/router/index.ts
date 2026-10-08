import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

function requireRole(redirectName: string, ...role: string[]) {
  return () => {
    const authStore = useAuthStore()

    if (!authStore.accessToken || !authStore.role) {
      return { name: 'login' }
    }

    if (!role.includes(authStore.role)) {
      return { name: redirectName }
    }
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      meta: { title: 'Inloggen' },
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/login',
      redirect: '/',
    },
    {
      path: '/register',
      name: 'register',
      meta: { title: 'Registreren' },
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/literature',
      name: 'literature',
      meta: { title: 'Literatuur' },
      beforeEnter: requireRole('literature', 'STUDENT', 'TEACHER'),
      component: () => import('../views/LiteratureView.vue'),
    },
    {
      path: '/reading-list',
      name: 'reading-list',
      meta: { title: 'Lijst' },
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingListView.vue'),
    },
    {
      path: '/reading-profile',
      name: 'reading-profile',
      meta: { title: 'Leesprofiel' },
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingProfileView.vue'),
    },
    {
      path: '/my-teacher',
      name: 'my-teacher',
      meta: { title: 'Docent' },
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/TeacherLinkView.vue'),
    },
    {
      path: '/reading-advice',
      name: 'reading-advice',
      meta: { title: 'Advies' },
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingAdviceView.vue'),
    },
    {
      path: '/my-students',
      name: 'my-students',
      meta: { title: 'Studenten' },
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherStudentsView.vue'),
    },
    {
      path: '/my-students/:studentId/reading-list',
      name: 'student-reading-list',
      meta: { title: 'Leeslijst student' },
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherStudentReadingListView.vue'),
    },
    {
      path: '/my-students/:studentId/add-literature',
      name: 'student-add-literature',
      meta: { title: 'Literatuur toevoegen' },
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherAddLiteratureView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'literature' },
    },
  ],
})

router.afterEach((to) => {
  document.title = `Bookie | ${to.meta.title ?? 'Inloggen'}`
})

export default router

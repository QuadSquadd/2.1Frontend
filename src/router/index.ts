import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
      beforeEnter: requireRole('literature', 'STUDENT', 'TEACHER'),
      component: () => import('../views/LiteratureView.vue'),
    },
    {
      path: '/reading-list',
      name: 'reading-list',
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingListView.vue'),
    },
    {
      path: '/reading-profile',
      name: 'reading-profile',
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingProfileView.vue'),
    },
    {
      path: '/my-teacher',
      name: 'my-teacher',
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/TeacherLinkView.vue'),
    },
    {
      path: '/reading-advice',
      name: 'reading-advice',
      beforeEnter: requireRole('literature', 'STUDENT'),
      component: () => import('../views/ReadingAdviceView.vue'),
    },
    {
      path: '/my-students',
      name: 'my-students',
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherStudentsView.vue'),
    },
    {
      path: '/my-students/:studentId/reading-list',
      name: 'student-reading-list',
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherStudentReadingListView.vue'),
    },
    {
      path: '/my-students/:studentId/add-literature',
      name: 'student-add-literature',
      beforeEnter: requireRole('literature', 'TEACHER'),
      component: () => import('../views/TeacherAddLiteratureView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'literature' },
    },
  ],
})

export default router

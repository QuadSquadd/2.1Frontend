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
    {
      path: '/reading-profile',
      name: 'reading-profile',
      component: () => import('../views/ReadingProfileView.vue'),
    },
    {
      path: '/my-teacher',
      name: 'my-teacher',
      component: () => import('../views/TeacherLinkView.vue'),
    },
    {
      path: '/reading-advice',
      name: 'reading-advice',
      component: () => import('../views/ReadingAdviceView.vue'),
    },
    {
      path: '/my-students',
      name: 'my-students',
      component: () => import('../views/TeacherStudentsView.vue'),
    },
    {
      path: '/my-students/:studentId/reading-list',
      name: 'student-reading-list',
      component: () => import('../views/TeacherStudentReadingListView.vue'),
    },
    {
      path: '/my-students/:studentId/add-literature',
      name: 'student-add-literature',
      component: () => import('../views/TeacherAddLiteratureView.vue'),
    },
  ],
})

export default router

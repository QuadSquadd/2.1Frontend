<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  getAllTeachers,
  getAssignTeacherToStudentUrl,
  getMyTeacher,
  type ApiErrorResponseDto,
  type Teacher,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'

const authStore = useAuthStore()
const teachers = ref<Teacher[]>([])
const currentTeacher = ref<Teacher | null>(null)
const isLoading = ref(true)
const linkingId = ref<string | null>(null)
const errorMessage = ref('')
const successMessage = ref('')

const isStudent = computed(() => !!authStore.accessToken && authStore.role === 'STUDENT')

const introText = computed(() =>
  currentTeacher.value
    ? 'Wisselt je docent? Kies hieronder een andere docent.'
    : 'Kies je docent uit de lijst om jezelf te koppelen.',
)

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

function handleUnauthorized() {
  authStore.clearAccessToken()
  errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
}

async function loadData() {
  errorMessage.value = ''
  isLoading.value = true

  if (!isStudent.value) {
    errorMessage.value = 'Docenten koppelen is alleen beschikbaar voor ingelogde studenten.'
    isLoading.value = false
    return
  }

  try {
    const [teachersResult, myTeacherResult] = await Promise.all([
      getAllTeachers(authHeaders()),
      getMyTeacher(authHeaders()),
    ])

    if (teachersResult.status === 401 || myTeacherResult.status === 401) {
      handleUnauthorized()
      return
    }

    if (teachersResult.status !== 200) {
      errorMessage.value = teachersResult.data.message || 'De docenten konden niet worden geladen.'
      return
    }

    teachers.value = [...teachersResult.data].sort((a, b) => a.name.localeCompare(b.name, 'nl'))

    if (myTeacherResult.status === 200) {
      currentTeacher.value = myTeacherResult.data
    } else if (myTeacherResult.status !== 404) {
      errorMessage.value = myTeacherResult.data.message || 'Je huidige docent kon niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Loading teachers failed:', error)
    errorMessage.value = 'De docenten konden niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

async function linkTeacher(teacher: Teacher) {
  if (linkingId.value || teacher.id === currentTeacher.value?.id) return

  errorMessage.value = ''
  successMessage.value = ''
  linkingId.value = teacher.id

  try {
    // De backend antwoordt met platte tekst, dus de gegenereerde client (JSON.parse) wordt hier omzeild.
    const res = await fetch(getAssignTeacherToStudentUrl(teacher.id), { ...authHeaders(), method: 'POST' })

    if (res.ok) {
      currentTeacher.value = teacher
      successMessage.value = `${teacher.name} is nu je docent.`
      return
    }

    if (res.status === 401) {
      handleUnauthorized()
      return
    }

    const body = (await res.json().catch(() => null)) as ApiErrorResponseDto | null
    errorMessage.value = body?.message || 'De docent kon niet worden gekoppeld.'
  } catch (error: unknown) {
    console.error('Linking teacher failed:', error)
    errorMessage.value = 'De docent kon niet worden gekoppeld.'
  } finally {
    linkingId.value = null
  }
}

onMounted(loadData)
</script>

<template>
  <main class="teacher-page">
    <AppNavbar />
    <section class="teacher-content" aria-labelledby="teacher-title">
      <p class="teacher-eyebrow">STUDENT</p>
      <div class="teacher-heading">
        <h1 id="teacher-title">Mijn docent</h1>
        <p class="teacher-intro">{{ introText }}</p>
      </div>

      <p v-if="isLoading" class="state-message" aria-live="polite">Docenten laden...</p>

      <template v-else-if="isStudent">
        <section class="current-teacher" aria-live="polite">
          <span class="current-label">Huidige docent</span>
          <strong v-if="currentTeacher">{{ currentTeacher.name }}</strong>
          <span v-else class="current-empty">Nog geen docent gekoppeld</span>
        </section>

        <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" class="form-success" role="status">{{ successMessage }}</p>

        <p v-if="teachers.length === 0" class="state-message">Er zijn nog geen docenten beschikbaar.</p>

        <ul v-else class="teacher-list" aria-label="Docenten">
          <li v-for="teacher in teachers" :key="teacher.id" class="teacher-row"
            :class="{ 'is-current': teacher.id === currentTeacher?.id }">
            <span class="teacher-name">{{ teacher.name }}</span>
            <span v-if="teacher.id === currentTeacher?.id" class="current-badge">Huidige docent</span>
            <button v-else class="link-button" type="button" :disabled="linkingId !== null"
              @click="linkTeacher(teacher)">
              {{ linkingId === teacher.id ? 'Koppelen...' : currentTeacher ? 'Wisselen' : 'Kiezen' }}
            </button>
          </li>
        </ul>
      </template>

      <section v-else class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
      </section>
    </section>
  </main>
</template>

<style scoped>
.teacher-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.teacher-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.teacher-eyebrow {
  margin-bottom: 12px;
  color: #64816b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.teacher-heading {
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.teacher-heading h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 48px;
  font-weight: 400;
  line-height: 1.1;
}

.teacher-intro {
  margin-top: 12px;
  color: #68736b;
  font-size: 15px;
}

.current-teacher {
  margin: 30px 0 24px;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-left: 4px solid var(--forest);
  background: #fff;
}

.current-label {
  color: #64816b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
  text-transform: uppercase;
}

.current-teacher strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 24px;
  font-weight: 400;
}

.current-empty {
  color: #68736b;
}

.teacher-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.teacher-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 4px;
  border-bottom: 1px solid #e3e6dc;
}

.teacher-name {
  font-size: 16px;
}

.teacher-row.is-current .teacher-name {
  font-weight: 650;
}

.current-badge {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--mint);
  color: var(--forest);
  font-size: 13px;
  font-weight: 650;
}

.link-button {
  min-height: 40px;
  padding: 0 18px;
  border: 1px solid var(--forest);
  border-radius: 3px;
  background: transparent;
  color: var(--forest);
  font: inherit;
  cursor: pointer;
}

.link-button:hover:not(:disabled) {
  background: var(--forest);
  color: var(--paper);
}

.link-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.link-button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.form-error {
  margin-bottom: 14px;
  color: #a3321f;
  font-size: 14px;
}

.form-success {
  margin-bottom: 14px;
  color: #2f6b4a;
  font-size: 14px;
  font-weight: 650;
}

.state-message,
.error-state {
  margin-top: 30px;
  color: #68736b;
  font-size: 14px;
}

.error-state a {
  display: inline-block;
  margin-top: 12px;
  color: var(--forest);
  font-weight: 650;
  text-underline-offset: 3px;
}

@media (max-width: 600px) {
  .teacher-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .teacher-heading h1 {
    font-size: 40px;
  }
}
</style>

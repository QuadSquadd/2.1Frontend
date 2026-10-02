<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getMyStudents, type Student } from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'

const authStore = useAuthStore()
const students = ref<Student[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const isTeacher = computed(() => !!authStore.accessToken && authStore.role === 'TEACHER')

async function loadStudents() {
  errorMessage.value = ''
  isLoading.value = true

  if (!isTeacher.value) {
    errorMessage.value = 'Deze pagina is alleen beschikbaar voor ingelogde docenten.'
    isLoading.value = false
    return
  }

  try {
    const result = await getMyStudents({
      headers: { Authorization: `Bearer ${authStore.accessToken}` },
    })

    if (result.status === 200) {
      students.value = [...result.data].sort((a, b) => a.name.localeCompare(b.name, 'nl'))
    } else if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
    } else {
      errorMessage.value = result.data.message || 'Je studenten konden niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Loading students failed:', error)
    errorMessage.value = 'Je studenten konden niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadStudents)
</script>

<template>
  <main class="students-page">
    <AppNavbar />
    <section class="students-content" aria-labelledby="students-title">
      <p class="students-eyebrow">DOCENT</p>
      <div class="students-heading">
        <h1 id="students-title">Mijn studenten</h1>
        <p v-if="!isLoading && !errorMessage" class="result-count" aria-live="polite">
          {{ students.length }} {{ students.length === 1 ? 'student' : 'studenten' }}
        </p>
      </div>

      <p v-if="isLoading" class="state-message" aria-live="polite">Studenten laden...</p>

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="isTeacher" type="button" @click="loadStudents">Opnieuw proberen</button>
      </section>

      <p v-else-if="students.length === 0" class="state-message">
        Er zijn nog geen studenten aan jou gekoppeld.
      </p>

      <ul v-else class="student-list" aria-label="Studenten">
        <li v-for="student in students" :key="student.id" class="student-row">
          <span class="student-name">{{ student.name }}</span>
          <RouterLink class="list-button" :to="{ name: 'student-reading-list', params: { studentId: student.id } }">
            Bekijk leeslijst
          </RouterLink>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.students-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.students-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.students-eyebrow {
  margin-bottom: 12px;
  color: #64816b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.students-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.students-heading h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 48px;
  font-weight: 400;
  line-height: 1.1;
}

.result-count {
  padding-bottom: 6px;
  color: #68736b;
  font-size: 14px;
}

.student-list {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}

.student-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 4px;
  border-bottom: 1px solid #e3e6dc;
}

.student-name {
  font-size: 17px;
}

.list-button {
  display: inline-block;
  min-height: 40px;
  padding: 0 18px;
  border: 1px solid var(--forest);
  border-radius: 3px;
  color: var(--forest);
  line-height: 38px;
  text-decoration: none;
}

.list-button:hover {
  background: var(--forest);
  color: var(--paper);
}

.list-button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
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

.error-state button {
  min-height: 40px;
  margin-top: 14px;
  padding: 0 14px;
  border: 1px solid var(--forest);
  border-radius: 3px;
  background: transparent;
  color: var(--forest);
  font: inherit;
  cursor: pointer;
}

@media (max-width: 600px) {
  .students-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .students-heading h1 {
    font-size: 40px;
  }

  .student-row {
    flex-wrap: wrap;
  }
}
</style>

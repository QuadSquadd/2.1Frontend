<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  getMyStudents,
  getReadingList,
  type LiteratureResponseDto as Literature,
  type ReadingListResponseDto as ReadingList,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import ReadingListRating from '@/components/ReadingListRating.vue'

const route = useRoute()
const authStore = useAuthStore()
const studentId = computed(() => String(route.params.studentId))
const studentName = ref('')
const readingList = ref<ReadingList | null>(null)
const selectedLiterature = ref<Literature | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

const isTeacher = computed(() => !!authStore.accessToken && authStore.role === 'TEACHER')

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

async function load() {
  errorMessage.value = ''
  isLoading.value = true

  if (!isTeacher.value) {
    errorMessage.value = 'Deze pagina is alleen beschikbaar voor ingelogde docenten.'
    isLoading.value = false
    return
  }

  try {
    const [listResult, studentsResult] = await Promise.all([
      getReadingList(studentId.value, authHeaders()),
      getMyStudents(authHeaders()),
    ])

    if (listResult.status === 401 || studentsResult.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      return
    }

    if (studentsResult.status === 200) {
      studentName.value = studentsResult.data.find((student) => student.id === studentId.value)?.name ?? ''
    }

    if (listResult.status === 200) {
      readingList.value = listResult.data
    } else if (listResult.status === 403) {
      errorMessage.value = 'Je hebt geen toegang tot de leeslijst van deze student.'
    } else {
      errorMessage.value = listResult.data.message || 'De leeslijst kon niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Loading student reading list failed:', error)
    errorMessage.value = 'De leeslijst kon niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

onMounted(load)
</script>

<template>
  <main class="student-list-page">
    <AppNavbar />
    <section class="student-list-content" aria-labelledby="student-list-title">
      <RouterLink class="back-link" to="/my-students">&larr; Terug naar mijn studenten</RouterLink>
      <p class="student-list-eyebrow">LEESLIJST</p>
      <div class="student-list-heading">
        <h1 id="student-list-title">{{ studentName || 'Student' }}</h1>
        <div class="heading-actions">
          <p v-if="!isLoading && !errorMessage && readingList" class="result-count" aria-live="polite">
            {{ readingList.items.length }} {{ readingList.items.length === 1 ? 'item' : 'items' }}
          </p>
          <RouterLink
v-if="!errorMessage" class="add-button"
            :to="{ name: 'student-add-literature', params: { studentId } }">
            Boeken toevoegen
          </RouterLink>
        </div>
      </div>

      <LiteratureListSkeleton v-if="isLoading" :count="5" loading-label="Leeslijst laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="isTeacher" type="button" @click="load">Opnieuw proberen</button>
      </section>

      <p v-else-if="readingList?.items.length === 0" class="state-message">
        Deze student heeft nog niets op de leeslijst staan.
      </p>

      <div v-else-if="readingList" class="student-list-items" aria-label="Leeslijst van student">
        <LiteratureItem
v-for="item in readingList.items" :key="item.literatureId._id" :literature="item.literatureId"
          @select="selectedLiterature = $event">
          <template #controls>
            <ReadingListRating :read="item.read" :rating="item.rating" readonly />
          </template>
        </LiteratureItem>
      </div>

      <LiteratureDetailsDialog
v-if="selectedLiterature" :literature="selectedLiterature"
        @close="selectedLiterature = null" />
    </section>
  </main>
</template>

<style scoped>
.student-list-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.student-list-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 48px 0 88px;
}

.back-link {
  display: inline-block;
  margin-bottom: 28px;
  color: var(--forest);
  font-size: 14px;
  font-weight: 650;
  text-underline-offset: 3px;
}

.student-list-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.student-list-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.student-list-heading h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 48px;
  font-weight: 400;
  line-height: 1.1;
}

.result-count {
  padding-bottom: 6px;
  color: #42554a;
  font-size: 14px;
}

.heading-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.heading-actions .result-count {
  padding-bottom: 0;
}

.add-button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 20px;
  border-radius: 3px;
  background: var(--forest);
  color: var(--paper);
  font-weight: 650;
  white-space: nowrap;
  text-decoration: none;
}

.add-button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.student-list-items {
  margin-top: 30px;
}

.read-status,
.rating {
  padding: 6px 12px;
  border-radius: 999px;
  background: #e8ebe1;
  color: #4d5b53;
  font-size: 13px;
}

.read-status.is-read {
  background: var(--mint);
  color: var(--forest);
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
  .student-list-content {
    width: calc(100% - 44px);
    padding: 36px 0 64px;
  }

  .student-list-heading h1 {
    font-size: 40px;
  }

  .student-list-heading {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }

  .heading-actions {
    justify-content: space-between;
  }

  .add-button {
    min-height: 40px;
    padding: 0 16px;
    font-size: 14px;
  }
}
</style>

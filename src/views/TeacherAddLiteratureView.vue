<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  addLiteratureToReadingList,
  getLiterature,
  getMyStudents,
  getReadingList,
  type LiteratureResponseDto as Literature,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import AddToReadingListButton from '@/components/AddToReadingListButton.vue'

const route = useRoute()
const authStore = useAuthStore()
const studentId = computed(() => String(route.params.studentId))
const studentName = ref('')
const literature = ref<Literature[]>([])
const selectedLiterature = ref<Literature | null>(null)
const search = ref('')
const selectedGenre = ref('')
const selectedLevel = ref('')
const isLoading = ref(true)
const errorMessage = ref('')
const readingListStatus = ref<Record<string, 'adding' | 'added' | 'already-added' | 'error'>>({})

const isTeacher = computed(() => !!authStore.accessToken && authStore.role === 'TEACHER')

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'nl', { sensitivity: 'base' }),
  )
}

const availableGenres = computed(() => uniqueSorted(literature.value.flatMap((item) => item.genre ?? [])))
const availableLevels = computed(() => uniqueSorted(literature.value.map((item) => item.level)))

const filteredLiterature = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()

  return literature.value.filter((item) => {
    const matchesSearch =
      !query ||
      [item.title, item.author, item.description].some((value) => value.toLocaleLowerCase().includes(query))
    const matchesGenre = !selectedGenre.value || (item.genre ?? []).some((genre) => genre.trim() === selectedGenre.value)
    const matchesLevel = !selectedLevel.value || item.level.trim() === selectedLevel.value

    return matchesSearch && matchesGenre && matchesLevel
  })
})

async function load() {
  errorMessage.value = ''
  isLoading.value = true

  if (!isTeacher.value) {
    errorMessage.value = 'Deze pagina is alleen beschikbaar voor ingelogde docenten.'
    isLoading.value = false
    return
  }

  try {
    const [literatureResult, listResult, studentsResult] = await Promise.all([
      getLiterature(authHeaders()),
      getReadingList(studentId.value, authHeaders()),
      getMyStudents(authHeaders()),
    ])

    if ([literatureResult, listResult, studentsResult].some((result) => result.status === 401)) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      return
    }

    if (listResult.status === 403) {
      errorMessage.value = 'Je hebt geen toegang tot de leeslijst van deze student.'
      return
    }

    if (literatureResult.status !== 200) {
      errorMessage.value = literatureResult.data.message || 'De literatuur kon niet worden geladen.'
      return
    }

    literature.value = literatureResult.data

    if (studentsResult.status === 200) {
      studentName.value = studentsResult.data.find((student) => student.id === studentId.value)?.name ?? ''
    }

    if (listResult.status === 200) {
      for (const entry of listResult.data.items) {
        readingListStatus.value[entry.literatureId._id] = 'already-added'
      }
    }
  } catch (error: unknown) {
    console.error('Loading catalogue for student failed:', error)
    errorMessage.value = 'De literatuur kon niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

async function addToReadingList(item: Literature) {
  readingListStatus.value[item._id] = 'adding'

  try {
    const result = await addLiteratureToReadingList(studentId.value, { literatureId: item._id }, authHeaders())

    if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      readingListStatus.value[item._id] = 'error'
    } else if (result.status === 201) {
      readingListStatus.value[item._id] = 'added'
    } else if (result.status === 409) {
      readingListStatus.value[item._id] = 'already-added'
    } else {
      readingListStatus.value[item._id] = 'error'
    }
  } catch (error: unknown) {
    readingListStatus.value[item._id] = 'error'
    console.error('Failed to add literature to student reading list:', error)
  }
}

onMounted(load)
</script>

<template>
  <main class="add-page">
    <AppNavbar />
    <section class="add-content" aria-labelledby="add-title">
      <RouterLink class="back-link" :to="{ name: 'student-reading-list', params: { studentId } }">
        &larr; Terug naar de leeslijst
      </RouterLink>
      <p class="add-eyebrow">BOEKEN TOEVOEGEN AAN DE LEESLIJST VAN</p>
      <div class="add-heading">
        <h1 id="add-title">{{ studentName || 'Student' }}</h1>
        <p v-if="!isLoading && !errorMessage" class="result-count" aria-live="polite">
          {{ filteredLiterature.length }} {{ filteredLiterature.length === 1 ? 'item' : 'items' }}
        </p>
      </div>

      <div v-if="!errorMessage" class="add-filters">
        <div class="filter-field">
          <label class="filter-label" for="add-search">Zoek in de collectie</label>
          <input
id="add-search" v-model="search" class="filter-input" type="search"
            placeholder="Titel, auteur of beschrijving" />
        </div>
        <div class="filter-field">
          <label class="filter-label" for="add-genre">Genre</label>
          <select id="add-genre" v-model="selectedGenre" class="filter-input">
            <option value="">Alle genres</option>
            <option v-for="genre in availableGenres" :key="genre" :value="genre">{{ genre }}</option>
          </select>
        </div>
        <div class="filter-field">
          <label class="filter-label" for="add-level">Niveau</label>
          <select id="add-level" v-model="selectedLevel" class="filter-input">
            <option value="">Alle niveaus</option>
            <option v-for="level in availableLevels" :key="level" :value="level">{{ level }}</option>
          </select>
        </div>
      </div>

      <LiteratureListSkeleton v-if="isLoading" :count="10" loading-label="Literatuur laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="isTeacher" type="button" @click="load">Opnieuw proberen</button>
      </section>

      <p v-else-if="filteredLiterature.length === 0" class="state-message">
        Geen titels gevonden voor deze zoekopdracht.
      </p>

      <div v-else class="add-list" aria-label="Literatuurlijst">
        <LiteratureItem
v-for="item in filteredLiterature" :key="item._id" :literature="item"
          @select="selectedLiterature = $event">
          <template #controls>
            <AddToReadingListButton :status="readingListStatus[item._id]" @activate="addToReadingList(item)" />
          </template>
        </LiteratureItem>
      </div>

      <LiteratureDetailsDialog
v-if="selectedLiterature" :literature="selectedLiterature"
        @close="selectedLiterature = null">
        <template #actions="{ literature: selectedItem }">
          <AddToReadingListButton
:status="readingListStatus[selectedItem._id]"
            @activate="addToReadingList(selectedItem)" />
        </template>
      </LiteratureDetailsDialog>
    </section>
  </main>
</template>

<style scoped>
.add-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.add-content {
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

.add-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.add-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.add-heading h1 {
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

.add-filters {
  margin: 26px 0 8px;
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 16px;
}

.filter-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filter-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.filter-input {
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #c9cfc2;
  border-radius: 3px;
  background: #fff;
  color: inherit;
  font: inherit;
}

.filter-input:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 2px;
}

.add-list {
  margin-top: 22px;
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

@media (max-width: 700px) {
  .add-content {
    width: calc(100% - 44px);
    padding: 36px 0 64px;
  }

  .add-heading h1 {
    font-size: 40px;
  }

  .add-filters {
    grid-template-columns: 1fr;
  }
}
</style>

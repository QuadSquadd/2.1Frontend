<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getLiterature, getReadingList, type LiteratureResponseDto as Literature, addLiteratureToReadingList } from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import { readingLengths } from '@/constants/readingLengths'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import AddToReadingListButton from '@/components/AddToReadingListButton.vue'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const literature = ref<Literature[]>([])
const selectedLiterature = ref<Literature | null>(null)

function queryValue(key: string): string {
  const value = route.query[key]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}

const search = ref(queryValue('search'))
const selectedGenre = ref(queryValue('genre'))
const selectedLevel = ref(queryValue('level'))
const selectedLength = ref(queryValue('length'))
const selectedType = ref(queryValue('type'))
const isLoading = ref(true)
const errorMessage = ref('')
const readingListStatus = ref<Record<string, 'adding' | 'added' | 'already-added' | 'error'>>({})
const itemsPerPage = 15
const currentPage = ref(1)

function showLiteratureDetails(item: Literature) {
  selectedLiterature.value = item
}

function closeLiteratureDetails() {
  selectedLiterature.value = null
}

watch([search, selectedGenre, selectedLevel, selectedLength, selectedType], () => {
  currentPage.value = 1

  const filters = {
    search: search.value.trim(),
    genre: selectedGenre.value,
    level: selectedLevel.value,
    length: selectedLength.value,
    type: selectedType.value,
  }
  const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
  void router.replace({ query })
})

function uniqueSortedOptions(values: string[]): string[] {
  const optionsNormalizedValue = new Map<string, string>()

  for (const value of values) {
    const displayValue = value.trim()
    const normalizedValue = displayValue.toLocaleLowerCase()
    if (displayValue && !optionsNormalizedValue.has(normalizedValue)) {
      optionsNormalizedValue.set(normalizedValue, displayValue)
    }
  }

  return [...optionsNormalizedValue.values()].sort((first, second) =>
    first.localeCompare(second, 'nl', { sensitivity: 'base' }),
  )
}

const availableGenres = computed(() =>
  uniqueSortedOptions(literature.value.flatMap((item) => item.genre ?? [])),
)
const availableLevels = computed(() =>
  uniqueSortedOptions(literature.value.map((item) => item.level)),
)
const availableTypes = computed(() =>
  uniqueSortedOptions(literature.value.map((item) => item.type)),
)

const filteredLiterature = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  const normalizedGenre = selectedGenre.value.toLocaleLowerCase()
  const normalizedLevel = selectedLevel.value.toLocaleLowerCase()
  const normalizedLength = selectedLength.value.toLocaleLowerCase()
  const normalizedType = selectedType.value.toLocaleLowerCase()

  return literature.value.filter((item) => {
    const matchesSearch = !query ||
      [item.title, item.author, item.description]
        .some((value) => value.toLocaleLowerCase().includes(query))
    const matchesGenre = !normalizedGenre ||
      (item.genre ?? []).some((genre) =>
        genre.trim().toLocaleLowerCase() === normalizedGenre,
      )
    const matchesLevel = !normalizedLevel ||
      item.level.trim().toLocaleLowerCase() === normalizedLevel
    const matchesLength = !normalizedLength || (
      item.length !== undefined && (
        (normalizedLength === 'short' && item.length <= 150) ||
        (normalizedLength === 'medium' && item.length >= 151 && item.length <= 300) ||
        (normalizedLength === 'long' && item.length > 300)
      )
    )
    const matchesType = !normalizedType ||
      item.type.trim().toLocaleLowerCase() === normalizedType

    return matchesSearch && matchesGenre && matchesLevel && matchesLength && matchesType
  })
})

const pageCount = computed(() =>
  Math.ceil(filteredLiterature.value.length / itemsPerPage),
)
const paginatedLiterature = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredLiterature.value.slice(start, start + itemsPerPage)
})
const firstVisibleItem = computed(() =>
  filteredLiterature.value.length === 0 ? 0 : (currentPage.value - 1) * itemsPerPage + 1,
)
const lastVisibleItem = computed(() =>
  Math.min(currentPage.value * itemsPerPage, filteredLiterature.value.length),
)

// Waarden uit een gedeelde link die niet (meer) bestaan, zouden anders een lege lijst geven.
function clearUnknownFilters() {
  const known = (options: string[], value: string) =>
    options.some((option) => option.toLocaleLowerCase() === value.toLocaleLowerCase())

  if (selectedGenre.value && !known(availableGenres.value, selectedGenre.value)) selectedGenre.value = ''
  if (selectedLevel.value && !known(availableLevels.value, selectedLevel.value)) selectedLevel.value = ''
  if (selectedLength.value && !known(readingLengths.map(({ id }) => id), selectedLength.value)) selectedLength.value = ''
  if (selectedType.value && !known(availableTypes.value, selectedType.value)) selectedType.value = ''
}

async function loadLiterature() {
  errorMessage.value = ''
  isLoading.value = true

  if (!authStore.accessToken) {
    errorMessage.value = 'Log in om de literatuur te bekijken.'
    isLoading.value = false
    return
  }

  try {
    const headers = { Authorization: `Bearer ${authStore.accessToken}` }
    const studentId = authStore.studentId
    const [result, listResult] = await Promise.all([
      getLiterature({ headers }),
      authStore.role === 'STUDENT' && studentId ? getReadingList(studentId, { headers }) : null,
    ])

    if (result.status === 200) {
      literature.value = result.data
      clearUnknownFilters()

      if (listResult?.status === 200) {
        for (const entry of listResult.data.items) {
          readingListStatus.value[entry.literatureId._id] = 'already-added'
        }
      }
      return
    }

    if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      return
    }

    errorMessage.value = result.data.message || 'De literatuur kon niet worden geladen.'
  } catch (error: unknown) {
    console.error('Literature request failed:', error)
    errorMessage.value = 'De literatuur kon niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

async function addToReadingList(item: Literature) {
  const studentId = authStore.studentId
  const accessToken = authStore.accessToken
  if (!studentId || !accessToken) return

  readingListStatus.value[item._id] = 'adding'

  try {
    const result = await addLiteratureToReadingList(
      studentId,
      { literatureId: item._id },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    )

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
    console.error('Failed to add literature to reading list:', error)
  }
}

onMounted(loadLiterature)
</script>

<template>
  <main class="literature-page">
    <AppNavbar />

    <section class="collection-content" aria-labelledby="collection-title">
      <div class="collection-heading">
        <div>
          <p class="collection-eyebrow">BOEKEN, BIJ DE HAND</p>
          <h1 id="collection-title">Literatuur</h1>
        </div>
        <p v-if="!isLoading && !errorMessage" class="result-count" aria-live="polite">
          {{ filteredLiterature.length }} {{ filteredLiterature.length === 1 ? 'item' : 'items' }}
        </p>
      </div>

      <div class="collection-filters">
        <div class="filter-field filter-search">
          <label class="filter-label" for="literature-search">Zoek in de collectie</label>
          <input
id="literature-search" v-model="search" class="search-input" type="search"
            placeholder="Titel, auteur of beschrijving" />
        </div>
        <div class="filter-field">
          <label class="filter-label" for="genre-filter">Genre</label>
          <select id="genre-filter" v-model="selectedGenre" class="search-input">
            <option value="">Alle genres</option>
            <option v-for="genre in availableGenres" :key="genre" :value="genre">
              {{ genre }}
            </option>
          </select>
        </div>
        <div class="filter-field">
          <label class="filter-label" for="level-filter">Niveau</label>
          <select id="level-filter" v-model="selectedLevel" class="search-input">
            <option value="">Alle niveaus</option>
            <option v-for="level in availableLevels" :key="level" :value="level">
              {{ level }}
            </option>
          </select>
        </div>
        <div class="filter-field">
          <label class="filter-label" for="length-filter">Lengte</label>
          <select id="length-filter" v-model="selectedLength" class="search-input">
            <option value="">Alle lengtes</option>
            <option v-for="length in readingLengths" :key="length.id" :value="length.id">
              {{ length.label }}
            </option>
          </select>
        </div>
        <div class="filter-field">
          <label class="filter-label" for="type-filter">Type</label>
          <select id="type-filter" v-model="selectedType" class="search-input">
            <option value="">Alle types</option>
            <option v-for="type in availableTypes" :key="type" :value="type">
              {{ type }}
            </option>
          </select>
        </div>
      </div>

      <LiteratureListSkeleton v-if="isLoading" :count="10" loading-label="Literatuur laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else type="button" @click="loadLiterature">Opnieuw proberen</button>
      </section>

      <p v-else-if="literature.length === 0" class="state-message">
        Er is nog geen literatuur beschikbaar.
      </p>

      <p v-else-if="filteredLiterature.length === 0" class="state-message">
        Geen titels gevonden voor deze zoekopdracht.
      </p>

      <div v-else class="literature-list" aria-label="Literatuurlijst">
        <LiteratureItem
v-for="item in paginatedLiterature" :key="item._id" :literature="item"
          @select="showLiteratureDetails">
          <template #controls>
            <AddToReadingListButton
v-if="authStore.role === 'STUDENT'" :status="readingListStatus[item._id]"
              @activate="addToReadingList(item)" />
          </template>
        </LiteratureItem>
      </div>

      <nav
v-if="!isLoading && !errorMessage && filteredLiterature.length > 0" class="pagination"
        aria-label="Paginering literatuur">
        <button type="button" :disabled="currentPage === 1" @click="currentPage--">
          Vorige
        </button>
        <p aria-live="polite">
          {{ firstVisibleItem }}–{{ lastVisibleItem }} van {{ filteredLiterature.length }}
        </p>
        <button type="button" :disabled="currentPage >= pageCount" @click="currentPage++">
          Volgende
        </button>
      </nav>

      <LiteratureDetailsDialog
v-if="selectedLiterature" :literature="selectedLiterature"
        @close="closeLiteratureDetails">
        <template #actions="{ literature: selectedItem }">
          <AddToReadingListButton
v-if="authStore.role === 'STUDENT'" :status="readingListStatus[selectedItem._id]"
            @activate="addToReadingList(selectedItem)" />
        </template>
      </LiteratureDetailsDialog>
    </section>
  </main>
</template>

<style scoped>
.literature-page {
  --ink: #172923;
  --forest: #174537;
  --mint: #c4e1a3;
  --paper: #f5f4ee;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.error-state button {
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid rgb(245 244 238 / 55%);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.error-state button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 28px;
}

.pagination p {
  min-width: 110px;
  margin: 0;
  color: #42554a;
  font-size: 14px;
  text-align: center;
}

.pagination button {
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--forest);
  border-radius: 3px;
  background: transparent;
  color: var(--forest);
  font: inherit;
  cursor: pointer;
}

.pagination button:disabled {
  border-color: #d4d9cf;
  color: #89928b;
  cursor: not-allowed;
}

.pagination button:focus-visible {
  outline: 3px solid var(--forest);
  outline-offset: 3px;
}

.collection-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.collection-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.collection-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.collection-heading h1 {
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

.collection-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: end;
  gap: 16px;
  margin-top: 28px;
}

.filter-search {
  grid-column: 1 / -1;
}

.filter-field {
  min-width: 0;
}

.filter-label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 650;
}

.search-input {
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid #d4d9cf;
  border-radius: 3px;
  outline: none;
  background: #fffefa;
  color: var(--ink);
  font: inherit;
}

.search-input:focus-visible {
  border-color: var(--forest);
  box-shadow: 0 0 0 3px rgb(23 69 55 / 12%);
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
  margin-top: 14px;
  border-color: var(--forest);
  color: var(--forest);
}

@media (max-width: 600px) {
  .collection-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .collection-heading h1 {
    font-size: 40px;
  }

  .collection-filters {
    grid-template-columns: 1fr;
    gap: 12px;
  }

}
</style>

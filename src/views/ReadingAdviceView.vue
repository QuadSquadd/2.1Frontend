<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  addLiteratureToReadingList,
  getAdvice,
  getSimilarLiterature,
  type AdviceItemDto as AdviceItem,
  type LiteratureResponseDto as Literature,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import AddToReadingListButton from '@/components/AddToReadingListButton.vue'

const ADVICE_COUNT = 3

const authStore = useAuthStore()
const pool = ref<AdviceItem[]>([])
const page = ref(0)
const similar = ref<Record<string, AdviceItem[] | 'loading' | 'error'>>({})
const selectedLiterature = ref<Literature | null>(null)
const hasProfile = ref(false)
const isLoading = ref(true)
const errorMessage = ref('')
const readingListStatus = ref<Record<string, 'adding' | 'added' | 'already-added' | 'error'>>({})

const isStudent = computed(() => !!authStore.accessToken && authStore.role === 'STUDENT')
// De backend geeft meer dan 3 boeken terug; we tonen ze per 3.
const advice = computed(() =>
  pool.value.slice(page.value * ADVICE_COUNT, (page.value + 1) * ADVICE_COUNT),
)
const pageCount = computed(() => Math.ceil(pool.value.length / ADVICE_COUNT))

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

function newAdvice() {
  page.value = (page.value + 1) % pageCount.value
}

async function load() {
  errorMessage.value = ''
  isLoading.value = true

  const studentId = authStore.studentId
  if (!isStudent.value || !studentId) {
    errorMessage.value = 'Leesadvies is alleen beschikbaar voor ingelogde studenten.'
    isLoading.value = false
    return
  }

  try {
    const result = await getAdvice(authHeaders())

    if (result.status === 200) {
      hasProfile.value = true
      pool.value = result.data.items
      page.value = 0
    } else if (result.status === 404) {
      // Nog geen leesprofiel.
      hasProfile.value = false
    } else if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
    } else {
      errorMessage.value = result.data.message || 'Je leesadvies kon niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Loading reading advice failed:', error)
    errorMessage.value = 'Je leesadvies kon niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

async function showSimilar(literatureId: string) {
  similar.value[literatureId] = 'loading'

  try {
    const result = await getSimilarLiterature(literatureId, authHeaders())
    similar.value[literatureId] = result.status === 200 ? result.data.items : 'error'
  } catch (error: unknown) {
    console.error('Loading similar literature failed:', error)
    similar.value[literatureId] = 'error'
  }
}

async function addToReadingList(item: Literature) {
  const studentId = authStore.studentId
  if (!studentId || !authStore.accessToken) return

  readingListStatus.value[item._id] = 'adding'

  try {
    const result = await addLiteratureToReadingList(studentId, { literatureId: item._id }, authHeaders())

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

onMounted(load)
</script>

<template>
  <main class="advice-page">
    <AppNavbar />
    <section class="advice-content" aria-labelledby="advice-title">
      <p class="advice-eyebrow">STUDENT</p>
      <div class="advice-heading">
        <h1 id="advice-title">Mijn leesadvies</h1>
        <button
v-if="hasProfile && !isLoading && !errorMessage && pageCount > 1" class="refresh-button" type="button"
          @click="newAdvice">
          Nieuw advies
        </button>
      </div>

      <LiteratureListSkeleton v-if="isLoading" :count="ADVICE_COUNT" loading-label="Leesadvies laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="isStudent" type="button" @click="load">Opnieuw proberen</button>
      </section>

      <section v-else-if="!hasProfile" class="no-profile">
        <p>Om een leesadvies te krijgen hebben we eerst je leesprofiel nodig.</p>
        <RouterLink class="profile-link" to="/reading-profile">Leesprofiel invullen</RouterLink>
      </section>

      <p v-else-if="advice.length === 0" class="state-message">We hebben nog geen boeken gevonden die bij je passen.</p>

      <div v-else class="advice-list" aria-label="Leesadvies">
        <LiteratureItem
v-for="{ literature, reason } in advice" :key="literature._id" :literature="literature"
          @select="selectedLiterature = literature">
          <template #controls>
            <p class="advice-reason"><strong>Waarom dit boek?</strong> {{ reason }}</p>
            <AddToReadingListButton
:status="readingListStatus[literature._id]"
              @activate="addToReadingList(literature)" />
            <button
class="similar-button" type="button" :disabled="similar[literature._id] === 'loading'"
              @click="showSimilar(literature._id)">
              Vergelijkbare boeken
            </button>

            <p v-if="similar[literature._id] === 'loading'" class="similar-state">Laden...</p>
            <p v-else-if="similar[literature._id] === 'error'" class="similar-state" role="alert">
              Vergelijkbare boeken konden niet worden geladen.
            </p>
            <p v-else-if="similar[literature._id]?.length === 0" class="similar-state">
              Geen vergelijkbare boeken gevonden.
            </p>
            <ul v-else-if="similar[literature._id]" class="similar-list">
              <li v-for="other in (similar[literature._id] as AdviceItem[])" :key="other.literature._id">
                <button type="button" @click="selectedLiterature = other.literature">
                  {{ other.literature.title }}
                </button>
              </li>
            </ul>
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
.advice-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.advice-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.advice-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.advice-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.advice-heading h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 48px;
  font-weight: 400;
  line-height: 1.1;
}

.refresh-button,
.profile-link {
  display: inline-block;
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 3px;
  background: var(--forest);
  color: var(--paper);
  font: inherit;
  font-weight: 650;
  line-height: 44px;
  text-decoration: none;
  cursor: pointer;
}

.refresh-button:focus-visible,
.profile-link:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.advice-list {
  margin-top: 30px;
}

.advice-reason {
  flex-basis: 100%;
  margin: 0;
  color: #4d5b53;
  font-size: 14px;
  line-height: 1.5;
}

.similar-button,
.similar-list button {
  border: 0;
  background: transparent;
  color: var(--forest);
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.similar-state,
.similar-list {
  flex-basis: 100%;
  margin: 0;
  color: #4d5b53;
  font-size: 14px;
}

.advice-reason strong {
  color: var(--forest);
}

.no-profile {
  margin-top: 30px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  color: #68736b;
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
  .advice-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .advice-heading {
    flex-direction: column;
    align-items: start;
  }

  .advice-heading h1 {
    font-size: 40px;
  }
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  addLiteratureToReadingList,
  getLiterature,
  getReadingProfile,
  type Literature,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import AddToReadingListButton from '@/components/AddToReadingListButton.vue'

const ADVICE_COUNT = 3
const staticReason = 'Dit boek past bij jouw leesprofiel: het sluit aan op wat jij graag leest en op het niveau dat je hebt gekozen.'

const authStore = useAuthStore()
const allLiterature = ref<Literature[]>([])
const advice = ref<Literature[]>([])
const selectedLiterature = ref<Literature | null>(null)
const hasProfile = ref(false)
const isLoading = ref(true)
const isRefreshing = ref(false)
const errorMessage = ref('')
const readingListStatus = ref<Record<string, 'adding' | 'added' | 'already-added' | 'error'>>({})
let refreshTimer: ReturnType<typeof setTimeout> | undefined

const isStudent = computed(() => !!authStore.accessToken && authStore.role === 'STUDENT')
const showSkeleton = computed(() => isLoading.value || isRefreshing.value)

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

function pickAdvice(exclude: Literature[] = []) {
  const excludedIds = new Set(exclude.map((item) => item._id))
  let pool = allLiterature.value.filter((item) => !excludedIds.has(item._id))
  if (pool.length < ADVICE_COUNT) pool = [...allLiterature.value]

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }

  advice.value = pool.slice(0, ADVICE_COUNT)
}

function newAdvice() {
  if (isRefreshing.value) return

  isRefreshing.value = true
  refreshTimer = setTimeout(() => {
    pickAdvice(advice.value)
    isRefreshing.value = false
  }, 600)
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
    const profileResult = await getReadingProfile(studentId, authHeaders())

    if (profileResult.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      return
    }

    if (profileResult.status === 404) {
      hasProfile.value = false
      return
    }

    if (profileResult.status !== 200) {
      errorMessage.value = profileResult.data.message || 'Je leesprofiel kon niet worden geladen.'
      return
    }

    hasProfile.value = true

    const literatureResult = await getLiterature(authHeaders())

    if (literatureResult.status === 200) {
      allLiterature.value = literatureResult.data
      pickAdvice()
    } else if (literatureResult.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
    } else {
      errorMessage.value = literatureResult.data.message || 'De literatuur kon niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Loading reading advice failed:', error)
    errorMessage.value = 'Je leesadvies kon niet worden geladen.'
  } finally {
    isLoading.value = false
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
onBeforeUnmount(() => clearTimeout(refreshTimer))
</script>

<template>
  <main class="advice-page">
    <AppNavbar />
    <section class="advice-content" aria-labelledby="advice-title">
      <p class="advice-eyebrow">STUDENT</p>
      <div class="advice-heading">
        <h1 id="advice-title">Mijn leesadvies</h1>
        <button
v-if="hasProfile && !isLoading && !errorMessage" class="refresh-button" type="button"
          :disabled="isRefreshing" @click="newAdvice">
          Nieuw advies
        </button>
      </div>

      <LiteratureListSkeleton v-if="showSkeleton" :count="ADVICE_COUNT" loading-label="Leesadvies laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="isStudent" type="button" @click="load">Opnieuw proberen</button>
      </section>

      <section v-else-if="!hasProfile" class="no-profile">
        <p>Om een leesadvies te krijgen hebben we eerst je leesprofiel nodig.</p>
        <RouterLink class="profile-link" to="/reading-profile">Leesprofiel invullen</RouterLink>
      </section>

      <p v-else-if="advice.length === 0" class="state-message">Er is nog geen literatuur beschikbaar.</p>

      <div v-else class="advice-list" aria-label="Leesadvies">
        <LiteratureItem v-for="item in advice" :key="item._id" :literature="item" @select="selectedLiterature = item">
          <template #controls>
            <p class="advice-reason"><strong>Waarom dit boek?</strong> {{ staticReason }}</p>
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

.refresh-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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

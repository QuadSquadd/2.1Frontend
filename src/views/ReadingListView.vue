<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  addRatingToLiterature,
  getReadingList,
  removeLiteratureFromReadingList,
  type LiteratureResponseDto as Literature,
  type ReadingListResponseDto as ReadingList,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import AppNavbar from '@/components/AppNavbar.vue'
import LiteratureItem from '@/components/LiteratureItem.vue'
import LiteratureListSkeleton from '@/components/LiteratureListSkeleton.vue'
import LiteratureDetailsDialog from '@/components/LiteratureDetailsDialog.vue'
import RemoveFromReadingListButton from '@/components/RemoveFromReadingListButton.vue'
import ReadingListRating from '@/components/ReadingListRating.vue'

const authStore = useAuthStore()
const readingList = ref<ReadingList | null>(null)
const selectedLiterature = ref<Literature | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')
const removalStatus = ref<Record<string, 'removing' | 'removed' | 'error'>>({})
const savingRatings = ref<Record<string, boolean>>({})
const ratingError = ref('')

async function updateRating(literatureId: string, change: { read: boolean; rating?: number }) {
  if (!authStore.accessToken) return

  ratingError.value = ''
  savingRatings.value[literatureId] = true

  try {
    const result = await addRatingToLiterature(
      { literatureId, ...change },
      { headers: { Authorization: `Bearer ${authStore.accessToken}` } },
    )

    if (result.status === 201) {
      readingList.value = result.data
    } else if (result.status === 401) {
      authStore.clearAccessToken()
    } else {
      ratingError.value = 'Je beoordeling kon niet worden opgeslagen.'
    }
  } catch (error: unknown) {
    console.error('Saving rating failed:', error)
    ratingError.value = 'Je beoordeling kon niet worden opgeslagen.'
  } finally {
    savingRatings.value[literatureId] = false
  }
}

function showLiteratureDetails(literature: Literature) {
  selectedLiterature.value = literature
}

function closeLiteratureDetails() {
  selectedLiterature.value = null
}

async function removeFromReadingList(literature: Literature) {
  const studentId = authStore.studentId
  const accessToken = authStore.accessToken
  if (!studentId || !accessToken) return

  removalStatus.value[literature._id] = 'removing'

  try {
    const result = await removeLiteratureFromReadingList(
      studentId,
      { literatureId: literature._id },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    )

    if (result.status === 200) {
      readingList.value = result.data
      removalStatus.value[literature._id] = 'removed'
      return
    }

    if (result.status === 401) {
      authStore.clearAccessToken()
    }

    removalStatus.value[literature._id] = 'error'
  } catch (error: unknown) {
    removalStatus.value[literature._id] = 'error'
    console.error('Failed to remove literature from reading list:', error)
  }
}

async function loadReadingList() {
  errorMessage.value = ''
  isLoading.value = true

  const accessToken = authStore.accessToken
  const studentId = authStore.studentId

  if (!accessToken) {
    errorMessage.value = 'Log in om je leeslijst te bekijken.'
    isLoading.value = false
    return
  }

  if (authStore.role !== 'STUDENT' || !studentId) {
    errorMessage.value = 'Deze leeslijst is alleen beschikbaar voor studenten.'
    isLoading.value = false
    return
  }

  try {
    const result = await getReadingList(studentId, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (result.status === 200) {
      readingList.value = result.data
      return
    }

    if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
      return
    }

    errorMessage.value = result.data.message || 'Je leeslijst kon niet worden geladen.'
  } catch (error: unknown) {
    console.error('Reading list request failed:', error)
    errorMessage.value = 'Je leeslijst kon niet worden geladen.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadReadingList)
</script>

<template>
  <main class="reading-list-page">
    <AppNavbar />
    <section class="reading-list-content" aria-labelledby="reading-list-title">
      <p class="reading-list-eyebrow">STUDENT</p>
      <div class="reading-list-heading">
        <h1 id="reading-list-title">Mijn leeslijst</h1>
        <p v-if="!isLoading && !errorMessage && readingList" class="result-count" aria-live="polite">
          {{ readingList.items.length }} {{ readingList.items.length === 1 ? 'item' : 'items' }}
        </p>
      </div>

      <LiteratureListSkeleton v-if="isLoading" :count="5" loading-label="Leeslijst laden..." />

      <section v-else-if="errorMessage" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
        <button v-else-if="authStore.role === 'STUDENT'" type="button" @click="loadReadingList">
          Opnieuw proberen
        </button>
      </section>

      <p v-else-if="readingList?.items.length === 0" class="state-message">
        Je leeslijst is nog leeg.
      </p>

      <div v-else-if="readingList" class="reading-list-items" aria-label="Mijn leeslijst">
        <LiteratureItem
v-for="item in readingList.items" :key="item.literatureId._id" :literature="item.literatureId"
          @select="showLiteratureDetails">
          <template #controls>
            <ReadingListRating
:read="item.read" :rating="item.rating" :busy="savingRatings[item.literatureId._id]"
              @change="updateRating(item.literatureId._id, $event)" />
            <RemoveFromReadingListButton
:status="removalStatus[item.literatureId._id]"
              @activate="removeFromReadingList(item.literatureId)" />
            <p v-if="ratingError" class="state-message rating-error" role="alert">{{ ratingError }}</p>
          </template>
        </LiteratureItem>
      </div>
    </section>
    <LiteratureDetailsDialog v-if="selectedLiterature" :literature="selectedLiterature" @close="closeLiteratureDetails">
      <template #actions="{ literature: selectedItem }">
        <RemoveFromReadingListButton
:status="removalStatus[selectedItem._id]"
          @activate="removeFromReadingList(selectedItem)" />
      </template>
    </LiteratureDetailsDialog>
  </main>
</template>

<style scoped>
.reading-list-page {
  --ink: #172923;
  --paper: #f5f4ee;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.reading-list-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.reading-list-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.reading-list-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.reading-list-heading h1 {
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

.reading-list-items {
  margin-top: 30px;
}

.state-message,
.error-state {
  margin-top: 30px;
  color: #68736b;
  font-size: 14px;
}

.rating-error {
  align-self: center;
  margin-top: 0;
}

.error-state a {
  display: inline-block;
  margin-top: 12px;
  color: #174537;
  font-weight: 650;
  text-underline-offset: 3px;
}

.error-state button {
  min-height: 40px;
  margin-top: 14px;
  padding: 0 14px;
  border: 1px solid #174537;
  border-radius: 3px;
  background: transparent;
  color: #174537;
  font: inherit;
  cursor: pointer;
}

.error-state button:focus-visible {
  outline: 3px solid #c4e1a3;
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .reading-list-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .reading-list-heading h1 {
    font-size: 40px;
  }

  .reading-list-heading {
    align-items: start;
  }
}
</style>

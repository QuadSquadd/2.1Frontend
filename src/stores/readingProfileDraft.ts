import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { UpsertReadingProfileDto } from '@/api/generated/bookie'

// Een concept mag nog geen lengte hebben, de API-versie wel.
export type ReadingProfileForm = Omit<UpsertReadingProfileDto, 'desiredLength'> & {
  desiredLength: UpsertReadingProfileDto['desiredLength'] | ''
}

const STORAGE_KEY = 'reading_profile_draft'

function loadStoredDraft(): ReadingProfileForm | null {
  const raw = sessionStorage.getItem(STORAGE_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw) as ReadingProfileForm
  } catch {
    return null
  }
}

export const useReadingProfileDraftStore = defineStore('readingProfileDraft', () => {
  const draft = ref<ReadingProfileForm | null>(loadStoredDraft())

  function setDraft(value: ReadingProfileForm) {
    draft.value = JSON.parse(JSON.stringify(value)) as ReadingProfileForm
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft.value))
  }

  function clearDraft() {
    draft.value = null
    sessionStorage.removeItem(STORAGE_KEY)
  }

  return { draft, setDraft, clearDraft }
})

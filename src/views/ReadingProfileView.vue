<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  getReadingProfile,
  upsertReadingProfile,
} from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import { useReadingProfileDraftStore, type ReadingProfileForm } from '@/stores/readingProfileDraft'
import { readingLengths } from '@/constants/readingLengths'
import AppNavbar from '@/components/AppNavbar.vue'

type Option = { id: string; label: string }
type Question = { id: string; title: string; options: Option[] }

const levels: Option[] = [
  { id: '2F', label: '2F' },
  { id: '2F-3F', label: '2F-3F' },
  { id: '3F', label: '3F' },
  { id: '3F+', label: '3F+' },
]

const genres = ['Fantasy', 'Thriller', 'Mysterie', 'Romantiek', 'Sciencefiction', 'Horror', 'Avontuur', 'Humor', 'Biografie', 'Geschiedenis']
const themes = [
  'WOII', 'bedrog', 'biografie', 'burgerschap', 'creativiteit', 'criminaliteit', 'cultuur', 'detective',
  'doorzetten', 'ervaringen', 'eten', 'familie', 'filosofie', 'geheimen', 'geluk', 'gender', 'groei',
  'groepsdruk', 'herinneringen', 'hoop', 'huiselijk geweld', 'humor', 'identiteit', 'inzicht', 'jongeren',
  'levenslessen', 'liefde', 'macht', 'migratie', 'moederschap', 'moraal', 'mysterie', 'onderduik',
  'onderwijs', 'onderzoek', 'ontmoeting', 'ontwikkeling', 'oorlog', 'opgroeien', 'opvoeding', 'recht',
  'reizen', 'relaties', 'rouw', 'samenleving', 'schuld', 'spanning', 'sport', 'stalking', 'thriller',
  'veerkracht', 'verbondenheid', 'verlies', 'vriendschap', 'welzijn', 'zelfreflectie', 'ziekte',
  'zingeving', 'zorg',
]

const questions: Question[] = [
  {
    id: 'leeservaring',
    title: 'Als ik lees, dan wil ik dit voelen of ervaren:',
    options: [
      { id: 'spanning', label: 'Spanning' },
      { id: 'ontspanning', label: 'Ontspanning' },
      { id: 'drama', label: 'Drama' },
      { id: 'humor', label: 'Humor' },
      { id: 'sensatie', label: 'Sensatie' },
      { id: 'leren', label: 'Iets nieuws leren' },
      { id: 'herkenning', label: 'Herkenning (van personages, situaties of gebeurtenissen)' },
    ],
  },
  {
    id: 'waargebeurdOfFictie',
    title: 'Wil je liever een waargebeurd verhaal of fictie (een verzonnen verhaal) lezen?',
    options: [
      { id: 'waargebeurd', label: 'Waargebeurd' },
      { id: 'fictie', label: 'Fictie' },
      { id: 'maaktNietUit', label: 'Maakt niet uit' },
    ],
  },
  {
    id: 'tekstOfAfbeeldingen',
    title: 'Alleen tekst of tekst met afbeeldingen?',
    options: [
      { id: 'alleenTekst', label: 'Alleen tekst' },
      { id: 'metAfbeeldingen', label: 'Met afbeeldingen' },
      { id: 'maaktNietUit', label: 'Maakt niet uit' },
    ],
  },
]

const authStore = useAuthStore()
const draftStore = useReadingProfileDraftStore()
const router = useRouter()
const form = ref<ReadingProfileForm>(emptyForm())
const isFormReady = ref(false)
const hasProfile = ref(false)
const isLoading = ref(true)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

function emptyForm(): ReadingProfileForm {
  return { readingLevel: '', genres: [], themes: [], desiredLength: '', readingGoal: '', answers: {} }
}

const introText = computed(() =>
  hasProfile.value
    ? 'Pas je voorkeuren aan wanneer je smaak verandert.'
    : 'Vertel ons wat je graag leest, dan vinden we boeken die bij je passen.',
)

const missingRequiredFields = computed(() => {
  const missing: string[] = []
  if (!form.value.readingLevel) missing.push('Leesniveau')
  if (form.value.genres.length === 0) missing.push('Minstens één genre')
  if (form.value.themes.length === 0) missing.push('Minstens één thema')
  if (!form.value.desiredLength) missing.push('Gewenste leeslengte')
  if (!form.value.readingGoal.trim()) missing.push('Leesdoel')
  for (const question of questions) {
    if (!form.value.answers[question.id]) missing.push(question.title)
  }

  return missing
})
const isValid = computed(() => missingRequiredFields.value.length === 0)

function toggle(list: string[], value: string) {
  const index = list.indexOf(value)
  if (index === -1) list.push(value)
  else list.splice(index, 1)
}

function authHeaders() {
  return { headers: { Authorization: `Bearer ${authStore.accessToken}` } }
}

async function loadProfile() {
  errorMessage.value = ''
  isLoading.value = true

  const studentId = authStore.studentId
  if (!authStore.accessToken || authStore.role !== 'STUDENT' || !studentId) {
    errorMessage.value = 'Het leesprofiel is alleen beschikbaar voor ingelogde studenten.'
    isLoading.value = false
    return
  }

  try {
    const result = await getReadingProfile(studentId, authHeaders())

    if (result.status === 200) {
      const { readingLevel, genres, themes, desiredLength, readingGoal, answers } = result.data
      form.value = { readingLevel, genres: [...genres], themes: [...themes], desiredLength, readingGoal, answers: { ...answers } }
      hasProfile.value = true
    } else if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
    } else if (result.status !== 404) {
      errorMessage.value = result.data.message || 'Je leesprofiel kon niet worden geladen.'
    }
  } catch (error: unknown) {
    console.error('Reading profile request failed:', error)
    errorMessage.value = 'Je leesprofiel kon niet worden geladen.'
  } finally {
    // Een niet-opgeslagen concept gaat voor op de opgeslagen versie.
    if (draftStore.draft && authStore.accessToken) {
      form.value = JSON.parse(JSON.stringify(draftStore.draft)) as ReadingProfileForm
    }
    isFormReady.value = true
    isLoading.value = false
  }
}

watch(
  form,
  (value) => {
    if (isFormReady.value) draftStore.setDraft(value)
    successMessage.value = ''
  },
  { deep: true, flush: 'sync' },
)

async function saveProfile() {
  if (!isValid.value || isSaving.value) return

  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true

  try {
    const { desiredLength } = form.value
    if (!desiredLength) return

    const result = await upsertReadingProfile({ ...form.value, desiredLength }, authHeaders())

    if (result.status === 201) {
      hasProfile.value = true
      draftStore.clearDraft()
      successMessage.value = 'Je leesprofiel is opgeslagen.'
    } else if (result.status === 401) {
      authStore.clearAccessToken()
      errorMessage.value = 'Je sessie is verlopen. Log opnieuw in.'
    } else {
      errorMessage.value = result.data.message || 'Je leesprofiel kon niet worden opgeslagen.'
    }
  } catch (error: unknown) {
    console.error('Saving reading profile failed:', error)
    errorMessage.value = 'Er is een onverwachte fout opgetreden.'
  } finally {
    isSaving.value = false
  }
}

function discardChanges() {
  draftStore.clearDraft()
  void router.push({ name: 'literature' })
}

onMounted(loadProfile)
</script>

<template>
  <main class="profile-page">
    <AppNavbar />
    <section class="profile-content" aria-labelledby="profile-title">
      <p class="profile-eyebrow">STUDENT</p>
      <div class="profile-heading">
        <h1 id="profile-title">Mijn leesprofiel</h1>
        <p class="profile-intro">{{ introText }}</p>
      </div>

      <p v-if="isLoading" class="state-message" aria-live="polite">Leesprofiel laden...</p>

      <section v-else-if="!authStore.accessToken || authStore.role !== 'STUDENT'" class="error-state" role="alert">
        <p>{{ errorMessage }}</p>
        <RouterLink v-if="!authStore.accessToken" to="/">Naar inloggen</RouterLink>
      </section>

      <form v-else class="profile-form" @submit.prevent="saveProfile">
        <fieldset class="form-section">
          <legend>Leesniveau</legend>
          <div class="choice-row">
            <label
v-for="level in levels" :key="level.id" class="choice"
              :class="{ 'is-selected': form.readingLevel === level.id }">
              <input v-model="form.readingLevel" type="radio" name="readingLevel" :value="level.id" />
              {{ level.label }}
            </label>
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend>Genres <small>(meerdere mogelijk)</small></legend>
          <div class="choice-row">
            <label
v-for="genre in genres" :key="genre" class="choice"
              :class="{ 'is-selected': form.genres.includes(genre) }">
              <input type="checkbox" :checked="form.genres.includes(genre)" @change="toggle(form.genres, genre)" />
              {{ genre }}
            </label>
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend>Thema's <small>(meerdere mogelijk)</small></legend>
          <div class="choice-row">
            <label
v-for="theme in themes" :key="theme" class="choice capitalize"
              :class="{ 'is-selected': form.themes.includes(theme) }">
              <input type="checkbox" :checked="form.themes.includes(theme)" @change="toggle(form.themes, theme)" />
              {{ theme }}
            </label>
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend>Gewenste lengte</legend>
          <div class="choice-row">
            <label
v-for="length in readingLengths" :key="length.id" class="choice"
              :class="{ 'is-selected': form.desiredLength === length.id }">
              <input v-model="form.desiredLength" type="radio" name="desiredLength" :value="length.id" />
              {{ length.label }}
            </label>
          </div>
        </fieldset>

        <div class="form-section">
          <label class="section-label" for="readingGoal">Mijn leesdoel</label>
          <textarea
id="readingGoal" v-model="form.readingGoal" rows="3" maxlength="300"
            placeholder="Bijvoorbeeld: elke maand een boek uitlezen"></textarea>
        </div>

        <fieldset v-for="question in questions" :key="question.id" class="form-section">
          <legend>{{ question.title }}</legend>
          <div class="choice-row">
            <label
v-for="option in question.options" :key="option.id" class="choice"
              :class="{ 'is-selected': form.answers[question.id] === option.id }">
              <input v-model="form.answers[question.id]" type="radio" :name="question.id" :value="option.id" />
              {{ option.label }}
            </label>
          </div>
        </fieldset>

        <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" class="form-success" role="status">{{ successMessage }}</p>
        <div v-if="missingRequiredFields.length" class="form-hint" role="status">
          <p>Vul nog in:</p>
          <ul>
            <li v-for="field in missingRequiredFields" :key="field">{{ field }}</li>
          </ul>
        </div>

        <div class="profile-actions">
          <button class="save-button" type="submit" :disabled="!isValid || isSaving">
            {{ isSaving ? 'Opslaan...' : hasProfile ? 'Wijzigingen opslaan' : 'Leesprofiel opslaan' }}
          </button>
          <button class="discard-button" type="button" @click="discardChanges">
            Wijzigingen annuleren
          </button>
        </div>
      </form>
    </section>
  </main>
</template>

<style scoped>
.profile-page {
  --ink: #172923;
  --paper: #f5f4ee;
  --forest: #174537;
  --mint: #c4e1a3;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
}

.profile-content {
  width: min(100% - 56px, 900px);
  margin: 0 auto;
  padding: 68px 0 88px;
}

.profile-eyebrow {
  margin-bottom: 12px;
  color: #42554a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.profile-heading {
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.profile-heading h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 48px;
  font-weight: 400;
  line-height: 1.1;
}

.profile-intro {
  margin-top: 12px;
  color: #68736b;
  font-size: 15px;
}

.profile-form {
  display: grid;
  gap: 8px;
}

.form-section {
  min-width: 0;
  padding: 26px 0;
  border: 0;
  border-bottom: 1px solid #e3e6dc;
}

.form-section legend,
.section-label {
  display: block;
  margin-bottom: 14px;
  padding: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 20px;
}

.form-section legend small {
  color: #68736b;
  font-family: inherit;
  font-size: 13px;
}

.choice-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.choice {
  position: relative;
  padding: 10px 16px;
  border: 1px solid #c9cfc2;
  border-radius: 999px;
  background: #fff;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}

.choice.capitalize {
  text-transform: capitalize;
}

.choice:hover {
  border-color: var(--forest);
}

.choice.is-selected {
  border-color: var(--forest);
  background: var(--forest);
  color: var(--paper);
}

.choice input {
  position: absolute;
  opacity: 0;
  inset: 0;
  cursor: pointer;
}

.choice:has(input:focus-visible) {
  outline: 3px solid var(--mint);
  outline-offset: 2px;
}

textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #c9cfc2;
  border-radius: 3px;
  background: #fff;
  color: inherit;
  font: inherit;
  resize: vertical;
}

textarea:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 2px;
}

.profile-actions {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
}

.profile-actions button {
  box-sizing: border-box;
  width: 220px;
  height: 46px;
  padding: 0 12px;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.save-button {
  border: 0;
  border-radius: 3px;
  background: var(--forest);
  color: var(--paper);
}

.save-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.discard-button {
  border: 1px solid #c9cfc2;
  border-radius: 3px;
  background: transparent;
  color: var(--ink);
}

.save-button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.discard-button:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

.form-error {
  color: #a3321f;
  font-size: 14px;
}

.form-success {
  color: #2f6b4a;
  font-size: 14px;
  font-weight: 650;
}

.form-hint ul {
  margin: 4px 0 0;
  padding-left: 22px;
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
  .profile-content {
    width: calc(100% - 44px);
    padding: 46px 0 64px;
  }

  .profile-heading h1 {
    font-size: 40px;
  }

  .profile-actions button {
    width: calc(50% - 8px);
    padding: 0 6px;
    font-size: 13px;
  }
}
</style>

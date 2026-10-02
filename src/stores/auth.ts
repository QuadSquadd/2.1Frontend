import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { jwtDecode } from 'jwt-decode'
import { useReadingProfileDraftStore } from '@/stores/readingProfileDraft'

type AccessTokenPayload = {
  role?: string
  studentId?: string
}

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(
    sessionStorage.getItem('access_token'),
  )
  const role = computed(() => {
    if (!accessToken.value) return null

    try {
      return jwtDecode<AccessTokenPayload>(accessToken.value).role ?? null
    } catch {
      return null
    }
  })

  const studentId = computed(() => {
    if (!accessToken.value) return null

    try {
      return jwtDecode<AccessTokenPayload>(accessToken.value).studentId ?? null
    } catch {
      return null
    }
  })

  function setAccessToken(token: string) {
    accessToken.value = token
    sessionStorage.setItem('access_token', token)
  }

  function clearAccessToken() {
    accessToken.value = null
    sessionStorage.removeItem('access_token')
    useReadingProfileDraftStore().clearDraft()
  }

  return { accessToken, role, studentId, setAccessToken, clearAccessToken }
})

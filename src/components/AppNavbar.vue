<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

type NavigationTab = {
  label: string
  to: string
}

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const catalogTab: NavigationTab = { label: 'Catalogus', to: '/literature' }

const userLinksByRole: Record<string, NavigationTab[]> = {
  TEACHER: [{ label: 'Mijn studenten', to: '/my-students' }],
  STUDENT: [
    { label: 'Mijn leesprofiel', to: '/reading-profile' },
    { label: 'Mijn leesadvies', to: '/reading-advice' },
    { label: 'Mijn leeslijst', to: '/reading-list' },
    { label: 'Mijn docent', to: '/my-teacher' },
  ],
}

const tabs = computed(() => (authStore.role ? [catalogTab] : []))
const userLinks = computed(() => userLinksByRole[authStore.role ?? ''] ?? [])

const isMenuOpen = ref(false)
const menuRoot = ref<HTMLElement | null>(null)

function closeOnOutsideClick(event: MouseEvent) {
  if (menuRoot.value && !menuRoot.value.contains(event.target as Node)) isMenuOpen.value = false
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') isMenuOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', closeOnOutsideClick)
  document.addEventListener('keydown', closeOnEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeOnOutsideClick)
  document.removeEventListener('keydown', closeOnEscape)
})

async function logout() {
  isMenuOpen.value = false
  authStore.clearAccessToken()
  await router.push({ name: 'login' })
}
</script>

<template>
  <header class="app-navbar">
    <div class="navbar-inner">
      <RouterLink class="navbar-brand" to="/" aria-label="Bookie startpagina">
        Bookie<span>.</span>
      </RouterLink>

      <nav class="navbar-tabs" aria-label="Hoofdnavigatie">
        <RouterLink v-for="tab in tabs" :key="tab.to" class="navbar-tab" :to="tab.to" active-class="is-active">
          {{ tab.label }}
        </RouterLink>
      </nav>

      <div ref="menuRoot" class="user-menu">
        <button class="user-button" type="button" aria-label="Gebruikersmenu" aria-haspopup="menu"
          :aria-expanded="isMenuOpen" @click="isMenuOpen = !isMenuOpen">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
          </svg>
        </button>

        <div v-if="isMenuOpen" class="user-dropdown" role="menu">
          <RouterLink v-for="link in userLinks" :key="link.to" class="dropdown-item" role="menuitem" :to="link.to"
            :class="{ 'is-active': route.path === link.to }" @click="isMenuOpen = false">
            {{ link.label }}
          </RouterLink>
          <button class="dropdown-item dropdown-logout" type="button" role="menuitem" @click="logout">
            Uitloggen
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-navbar {
  --forest: #174537;
  --mint: #c4e1a3;
  --paper: #f5f4ee;
  color: var(--paper);
  background-color: var(--forest);
  background-image: repeating-linear-gradient(135deg,
      transparent 0,
      transparent 48px,
      rgb(255 255 255 / 3%) 49px,
      rgb(255 255 255 / 3%) 50px);
}

.navbar-inner {
  width: min(100%, 1080px);
  min-height: 82px;
  margin: 0 auto;
  padding: 0 28px;
  display: flex;
  align-items: center;
  gap: 32px;
}

.navbar-brand {
  flex: 0 0 auto;
  color: inherit;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 2px;
  text-decoration: none;
}

.navbar-brand span {
  color: var(--mint);
}

.navbar-tabs {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 6px;
}

.navbar-tab {
  padding: 10px 12px;
  border-bottom: 2px solid transparent;
  color: rgb(245 244 238 / 78%);
  font-size: 14px;
  text-decoration: none;
}

.navbar-tab:hover,
.navbar-tab.is-active {
  border-bottom-color: var(--mint);
  color: var(--paper);
}

.user-menu {
  position: relative;
}

.user-button {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: 1px solid rgb(245 244 238 / 55%);
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.user-button:hover,
.user-button[aria-expanded='true'] {
  background: rgb(255 255 255 / 12%);
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 10;
  min-width: 200px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  border-radius: 4px;
  background: var(--paper);
  box-shadow: 0 12px 30px rgb(0 0 0 / 22%);
}

.dropdown-item {
  padding: 10px 12px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: #172923;
  font: inherit;
  font-size: 14px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.dropdown-item:hover,
.dropdown-item.is-active {
  background: var(--mint);
}

.dropdown-logout {
  margin-top: 4px;
  border-top: 1px solid #d7dbd0;
  border-radius: 0 0 3px 3px;
}

.navbar-tab:focus-visible,
.user-button:focus-visible,
.dropdown-item:focus-visible {
  outline: 3px solid var(--mint);
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .navbar-inner {
    min-height: 70px;
    padding: 14px 22px;
    flex-wrap: wrap;
    gap: 12px;
  }

  .navbar-brand {
    flex: 1;
  }

  .navbar-tabs {
    order: 1;
    flex-basis: 100%;
  }
}
</style>

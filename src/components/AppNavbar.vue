<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

type NavigationTab = {
  label: string
  to: string
}

const authStore = useAuthStore()
const router = useRouter()

const catalogTab: NavigationTab = { label: 'Catalogus', to: '/literature' }

const tabsByRole: Record<string, NavigationTab[]> = {
  STUDENT: [catalogTab, { label: 'Mijn leeslijst', to: '/reading-list' }],
  TEACHER: [catalogTab],
  ADMIN: [catalogTab],
}

const tabs = computed(() => tabsByRole[authStore.role ?? ''] ?? [])

async function logout() {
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

      <button class="logout-button" type="button" @click="logout">Uitloggen</button>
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

.logout-button {
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid rgb(245 244 238 / 55%);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.logout-button:hover {
  background: rgb(255 255 255 / 9%);
}

.navbar-tab:focus-visible,
.logout-button:focus-visible {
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

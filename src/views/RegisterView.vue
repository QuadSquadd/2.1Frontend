<script setup lang="ts">
import { registerStudent } from '@/api/generated/bookie'
import { useAuthStore } from '@/stores/auth'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const username = ref('')
const password = ref('')
const name = ref('')
const message = ref('')
const router = useRouter()

async function submitRegistration() {
  message.value = '';

  try {
    const result = await registerStudent({
      username: username.value,
      password: password.value,
      name: name.value,
    })

    if (result.status === 201) {
      message.value = 'Registratie is gelukt.'
      const authStore = useAuthStore()
      authStore.setAccessToken(result.data.access_token)
      await router.push({ name: 'literature' })
      return
    }

    message.value = result.data.message ?? 'Er is een onbekende fout opgetreden bij de registratie.'
  } catch (error: unknown) {
    console.error('Registration request failed:', error)
    message.value = 'Er is een onbekende fout opgetreden bij de registratie.'
  }

}
</script>

<template>
  <main class="register-page">
    <section class="register-story" aria-label="Welkom bij Bookie">
      <RouterLink class="wordmark" to="/" aria-label="Naar de startpagina van Bookie">Bookie<span>.</span></RouterLink>

      <div class="story-copy">
        <p class="eyebrow">BOEKEN, BIJ DE HAND</p>
        <h1>Begin aan je<br />volgende hoofdstuk.</h1>
        <p class="story-note">Maak je Bookie-account aan en ontdek je volgende favoriet.</p>
      </div>

      <p class="story-footer">Een fijne plek voor je volgende hoofdstuk.</p>
    </section>

    <section class="register-panel" aria-labelledby="register-heading">
      <div class="register-form-wrap">
        <p class="eyebrow form-eyebrow">VOOR STUDENTEN</p>
        <h2 id="register-heading">Account aanmaken</h2>
        <p class="form-intro">Kies een gebruikersnaam en wachtwoord om je te registreren.</p>

        <form class="register-form" @submit.prevent="submitRegistration">
          <label for="username">Gebruikersnaam</label>
          <input
id="username" v-model="username" name="username" type="text" autocomplete="username"
            placeholder="Kies een gebruikersnaam" required />

          <label for="password">Wachtwoord</label>
          <input
id="password" v-model="password" name="password" type="password" autocomplete="new-password"
            placeholder="Kies een wachtwoord" required />

          <label for="name">Naam</label>
          <input
id="name" v-model="name" name="name" type="text" autocomplete="name" placeholder="Je volledige naam"
            required />

          <button type="submit">Registreren <span aria-hidden="true">→</span></button>
          <p v-if="message" class="form-message" role="status">{{ message }}</p>
        </form>

        <p class="login-prompt">Heb je al een account? <RouterLink to="/login">Log in</RouterLink>.</p>
      </div>

      <p class="panel-footer">© 2026 Bookie</p>
    </section>
  </main>
</template>

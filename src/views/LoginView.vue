<script setup lang="ts">
import { loginUser } from '@/api/generated/bookie'
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

const username = ref('')
const password = ref('')
const message = ref('')
const router = useRouter()

async function submitLogin() {
  message.value = ''
  try {
    const result = await loginUser({
      username: username.value,
      password: password.value,
    })

    if (result.status === 200) {
      message.value = 'Inloggen is gelukt.'
      const authStore = useAuthStore()
      authStore.setAccessToken(result.data.access_token)
      await router.push({ name: 'literature' })
      return
    }

    message.value = result.data.message ?? 'Er is een onbekende fout opgetreden bij het inloggen.'
  } catch (error: unknown) {
    console.error('Login request failed:', error)
    message.value = 'Er is een onbekende fout opgetreden bij het inloggen.'
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-story" aria-label="Welkom">
      <RouterLink class="wordmark" to="/" aria-label="Naar de startpagina van Bookie">Bookie<span>.</span></RouterLink>

      <div class="story-copy">
        <p class="eyebrow">JOUW PLEK OM VERDER TE LEZEN</p>
        <h1>Fijn dat je<br />er weer bent.</h1>
        <p class="story-note">Ga verder waar je gebleven was.</p>
      </div>

      <p class="story-footer">Een fijne plek voor je volgende hoofdstuk.</p>
    </section>

    <section class="login-panel" aria-labelledby="login-heading">
      <div class="login-form-wrap">
        <p class="eyebrow form-eyebrow">TOEGANG TOT JE ACCOUNT</p>
        <h2 id="login-heading">Inloggen</h2>
        <p class="form-intro">Vul je gegevens in om verder te gaan.</p>

        <form class="login-form" @submit.prevent="submitLogin">
          <label for="username">Gebruikersnaam</label>
          <input
id="username" v-model="username" name="username" type="text" autocomplete="username"
            placeholder="Je gebruikersnaam" required />

          <label for="password">Wachtwoord</label>
          <input
id="password" v-model="password" name="password" type="password" autocomplete="current-password"
            placeholder="Je wachtwoord" required />

          <button type="submit">Inloggen <span aria-hidden="true">→</span></button>
          <p v-if="message" class="form-message" role="status">{{ message }}</p>
        </form>
        <p class="register-prompt">Nog geen account? <RouterLink to="/register">Registreer je als student</RouterLink>.
        </p>
      </div>

      <p class="panel-footer">© 2026 Bookie</p>
    </section>
  </main>
</template>

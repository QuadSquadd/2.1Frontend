<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, onMounted, ref } from 'vue'
import { BookOpen, X } from '@lucide/vue'
import type { LiteratureResponseDto as Literature } from '@/api/generated/bookie'

const props = defineProps<{
  literature: Literature
}>()

const emit = defineEmits<{
  close: []
}>()

const closeButton = ref<HTMLButtonElement | null>(null)
let previousFocusedElement: HTMLElement | null = null
let previousBodyOverflow = ''

const safeUrl = computed(() => {
  if (!props.literature.url) return null

  try {
    const parsedUrl = new URL(props.literature.url)
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:'
      ? parsedUrl.href
      : null
  } catch {
    return null
  }
})

onBeforeMount(() => {
  previousFocusedElement = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null
})

onMounted(() => {
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  closeButton.value?.focus()
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  previousFocusedElement?.focus()
})
</script>

<template>
  <Teleport to="body">
    <div class="dialog-backdrop" @click.self="emit('close')">
      <section
class="literature-dialog" role="dialog" aria-modal="true" aria-labelledby="literature-dialog-title"
        tabindex="-1" @keydown.esc.stop.prevent="emit('close')">
        <button
ref="closeButton" class="dialog-close" type="button" aria-label="Sluiten" title="Sluiten"
          @click="emit('close')">
          <X :size="20" />
        </button>

        <header class="dialog-header">
          <span class="dialog-icon" aria-hidden="true">
            <BookOpen :size="26" :stroke-width="1.7" />
          </span>
          <div class="dialog-heading">
            <div class="literature-meta">
              <span>{{ literature.type }}</span>
              <span v-if="literature.level">Niveau {{ literature.level }}</span>
            </div>
            <h2 id="literature-dialog-title">{{ literature.title }}</h2>
            <p class="dialog-author">{{ literature.author }}</p>
          </div>
        </header>

        <div class="dialog-body">
          <section class="detail-section">
            <h3>Beschrijving</h3>
            <p>{{ literature.description }}</p>
          </section>

          <dl class="detail-grid">
            <div v-if="literature.length !== undefined" class="detail-section">
              <dt>Lengte</dt>
              <dd>{{ literature.length  > 1 ? literature.length + " pagina's" : literature.length + " pagina" }}</dd>
            </div>
            <div v-if="literature.genre?.length" class="detail-section">
              <dt>Genres</dt>
              <dd class="detail-tags">
                <span v-for="genre in literature.genre" :key="genre" class="detail-tag">
                  {{ genre }}
                </span>
              </dd>
            </div>
            <div v-if="literature.themes?.length" class="detail-section">
              <dt>Thema's</dt>
              <dd class="detail-tags">
                <span v-for="theme in literature.themes" :key="theme" class="detail-tag">
                  {{ theme }}
                </span>
              </dd>
            </div>
            <div v-if="literature.url" class="detail-section detail-url">
              <dt>URL</dt>
              <dd>
                <a v-if="safeUrl" :href="safeUrl" target="_blank" rel="noopener noreferrer">
                  {{ literature.url }}
                </a>
                <span v-else>{{ literature.url }}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div v-if="$slots.actions" class="dialog-actions">
          <slot name="actions" :literature="literature" />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(15 28 23 / 64%);
}

.literature-dialog {
  position: relative;
  width: min(100%, 720px);
  max-height: min(82vh, 760px);
  overflow: auto;
  padding: 36px;
  border-top: 5px solid #174537;
  border-radius: 4px;
  background: #f5f4ee;
  color: #172923;
  box-shadow: 0 18px 60px rgb(0 0 0 / 24%);
}

.dialog-close {
  position: absolute;
  top: 18px;
  right: 18px;
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 1px solid #d4d9cf;
  border-radius: 3px;
  background: #fffefa;
  color: #174537;
  cursor: pointer;
}

.dialog-close:hover {
  background: #e4efdc;
}

.dialog-close:focus-visible,
.detail-url a:focus-visible {
  outline: 3px solid #8ba77d;
  outline-offset: 3px;
}

.dialog-header {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 18px;
  padding-right: 42px;
  padding-bottom: 28px;
  border-bottom: 1px solid #d7dbd0;
}

.dialog-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 4px;
  background: #e4efdc;
  color: #174537;
}

.literature-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-bottom: 8px;
  color: #64816b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.dialog-heading h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 32px;
  font-weight: 400;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.dialog-author {
  margin-top: 7px;
  color: #68736b;
  font-size: 15px;
}

.dialog-body {
  display: grid;
  gap: 26px;
  padding-top: 26px;
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 26px;
  padding-top: 22px;
  border-top: 1px solid #d7dbd0;
}

.detail-section h3,
.detail-section dt {
  margin: 0 0 8px;
  color: #64816b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.detail-section p,
.detail-section dd {
  margin: 0;
  color: #35463c;
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px 28px;
  margin: 0;
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.detail-tag {
  padding: 4px 8px;
  border-radius: 3px;
  background: #e4efdc;
  color: #345c48;
  font-size: 12px;
}

.detail-url a {
  color: #174537;
  text-underline-offset: 3px;
}

@media (max-width: 600px) {
  .dialog-backdrop {
    padding: 12px;
  }

  .literature-dialog {
    max-height: 90vh;
    padding: 26px 20px;
  }

  .dialog-close {
    top: 12px;
    right: 12px;
  }

  .dialog-header {
    grid-template-columns: 38px minmax(0, 1fr);
    gap: 12px;
    padding-right: 36px;
  }

  .dialog-icon {
    width: 38px;
    height: 38px;
  }

  .dialog-heading h2 {
    font-size: 26px;
  }

  .detail-grid {
    grid-template-columns: 1fr;
    gap: 18px;
  }
}
</style>

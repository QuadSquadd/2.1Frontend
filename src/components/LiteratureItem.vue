<script setup lang="ts">
import type { Literature } from '@/api/generated/bookie'
import { BookOpen } from '@lucide/vue'

const props = defineProps<{
  literature: Literature
}>()

const emit = defineEmits<{
  select: [literature: Literature]
}>()

function selectLiterature() {
  emit('select', props.literature)
}
</script>

<template>
  <article class="literature-item">
    <div class="literature-item-main" role="button" tabindex="0" aria-haspopup="dialog" @click="selectLiterature"
      @keydown.enter.prevent="selectLiterature" @keydown.space.prevent="selectLiterature">
      <span class="literature-icon" aria-hidden="true">
        <BookOpen :size="24" :stroke-width="1.7" />
      </span>
      <div class="literature-content">
        <div class="literature-meta">
          <span class="literature-type">{{ literature.type }}</span>
          <span v-if="literature.level" class="literature-level">
            Niveau {{ literature.level }}
          </span>
        </div>
        <h2>{{ literature.title }}</h2>
        <p class="literature-author">{{ literature.author }}</p>
        <p class="literature-description">{{ literature.description }}</p>
        <div v-if="literature.genre?.length" class="literature-genres" aria-label="Genres">
          <span v-for="genre in literature.genre" :key="genre" class="literature-genre">
            {{ genre }}
          </span>
        </div>
      </div>
    </div>
    <div v-if="$slots.controls" class="literature-controls">
      <slot name="controls" />
    </div>
  </article>
</template>

<style scoped>
.literature-item {
  padding: 24px 2px 26px;
  border-bottom: 1px solid #d7dbd0;
}

.literature-item-main {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 18px;
  cursor: pointer;
  transition: background-color 140ms ease;
}

.literature-item-main:hover {
  background: #eff2e9;
}

.literature-item-main:focus-visible {
  outline: 2px solid #174537;
  outline-offset: -2px;
}

.literature-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 16px 0 0 62px;
}

.literature-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 4px;
  background: #e4efdc;
  color: #174537;
}

.literature-content {
  min-width: 0;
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

.literature-level {
  color: #777f75;
}

h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 25px;
  font-weight: 400;
  line-height: 1.25;
}

.literature-author {
  margin-top: 5px;
  color: #68736b;
  font-size: 14px;
}

.literature-description {
  max-width: 720px;
  margin-top: 12px;
  color: #35463c;
  font-size: 14px;
  line-height: 1.7;
}

.literature-genres {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.literature-genre {
  padding: 4px 8px;
  border-radius: 3px;
  background: #e4efdc;
  color: #345c48;
  font-size: 11px;
  font-weight: 650;
}

@media (max-width: 600px) {
  .literature-item-main {
    grid-template-columns: 38px minmax(0, 1fr);
    gap: 12px;
  }

  .literature-controls {
    margin-left: 50px;
  }

  .literature-icon {
    width: 38px;
    height: 38px;
  }

  h2 {
    font-size: 22px;
  }
}
</style>

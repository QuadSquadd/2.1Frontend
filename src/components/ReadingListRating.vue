<script setup lang="ts">
import { Star } from '@lucide/vue'

const props = defineProps<{
  read: boolean
  rating?: number
  readonly?: boolean
  busy?: boolean
}>()

const emit = defineEmits<{
  change: [payload: { read: boolean; rating?: number }]
}>()

function toggleRead(event: Event) {
  emit('change', { read: (event.target as HTMLInputElement).checked })
}

function toggleReadOnEnter(event: KeyboardEvent) {
  if (event.currentTarget instanceof HTMLInputElement) {
    event.currentTarget.click()
  }
}

function setRating(value: number) {
  emit('change', { read: true, rating: value })
}
</script>

<template>
  <div class="rating-control" @click.stop>
    <template v-if="!readonly">
      <label class="read-toggle" :class="{ 'is-read': read }">
        <input type="checkbox" :checked="read" :disabled="busy" @change="toggleRead" @keydown.enter.prevent="toggleReadOnEnter" />
        Gelezen
      </label>

      <div v-if="read" class="stars" role="radiogroup" aria-label="Beoordeling">
        <button
v-for="value in 5" :key="value" class="star-button" type="button" role="radio"
          :aria-checked="props.rating === value" :aria-label="`${value} ${value === 1 ? 'ster' : 'sterren'}`"
          :disabled="busy" @click="setRating(value)">
          <Star :size="22" :stroke-width="1.7" :fill="value <= (props.rating ?? 0) ? 'currentColor' : 'none'" />
        </button>
      </div>
    </template>

    <template v-else>
      <span class="read-status" :class="{ 'is-read': read }">{{ read ? 'Gelezen' : 'Nog niet gelezen' }}</span>
      <div v-if="read && rating" class="stars" role="img" :aria-label="`Beoordeling: ${rating} van 5 sterren`">
        <Star
v-for="value in 5" :key="value" :size="20" :stroke-width="1.7"
          :fill="value <= rating ? 'currentColor' : 'none'" class="star-static" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.rating-control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.read-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid #174537;
  border-radius: 3px;
  background: transparent;
  color: #174537;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.read-toggle:hover:not(.is-read) {
  background: #eff2e9;
}

.read-toggle.is-read {
  border-color: #8ba77d;
  background: #e4efdc;
  color: #174537;
}

.read-toggle input {
  width: 16px;
  height: 16px;
  accent-color: #174537;
}

.read-toggle:has(input:focus-visible) {
  outline: 3px solid #8ba77d;
  outline-offset: 3px;
}

.stars {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: #c98a1b;
}

.star-button {
  display: grid;
  place-items: center;
  padding: 4px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.star-button:hover:not(:disabled) {
  background: #f6efdc;
}

.star-button:focus-visible {
  outline: 3px solid #8ba77d;
  outline-offset: 2px;
}

.read-status {
  padding: 6px 12px;
  border-radius: 999px;
  background: #e8ebe1;
  color: #4d5b53;
  font-size: 13px;
}

.read-status.is-read {
  background: #c4e1a3;
  color: #174537;
  font-weight: 650;
}
</style>

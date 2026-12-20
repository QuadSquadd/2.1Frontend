<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status?: 'adding' | 'added' | 'already-added' | 'error'
}>()

const emit = defineEmits<{
  activate: []
}>()

const isDisabled = computed(
  () => props.status === 'adding' || props.status === 'added' || props.status === 'already-added',
)

const label = computed(() => {
  if (props.status === 'adding') return 'Toevoegen...'
  if (props.status === 'added') return 'Toegevoegd aan leeslijst'
  if (props.status === 'already-added') return 'Staat al op de leeslijst'
  if (props.status === 'error') return 'Mislukt, probeer opnieuw'
  return 'Zet op leeslijst'
})
</script>

<template>
  <button
class="add-button" :class="{
    'is-added': status === 'added',
    'is-already-added': status === 'already-added',
    'is-error': status === 'error',
  }" type="button" :disabled="isDisabled" @click.stop="emit('activate')">
    <span v-if="status === 'added'" aria-hidden="true">&#10003;</span>
    <span aria-live="polite">{{ label }}</span>
  </button>
</template>

<style scoped>
.add-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid #174537;
  border-radius: 3px;
  background: #174537;
  color: #f5f4ee;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.add-button:hover:not(:disabled) {
  background: #225c49;
}

.add-button:focus-visible {
  outline: 3px solid #8ba77d;
  outline-offset: 3px;
}

.add-button:disabled {
  cursor: default;
}

.add-button.is-added {
  border-color: #8ba77d;
  background: #e4efdc;
  color: #174537;
}

.add-button.is-already-added {
  border-color: #aeb8aa;
  background: #eef0e9;
  color: #435349;
}

.add-button.is-error {
  border-color: #a74e37;
  background: transparent;
  color: #873d2c;
}
</style>

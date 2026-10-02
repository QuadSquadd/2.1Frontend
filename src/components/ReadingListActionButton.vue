<script setup lang="ts">
import { computed } from 'vue'
import { Trash2 } from '@lucide/vue'

type ActionStatus =
  | 'adding'
  | 'added'
  | 'already-added'
  | 'removing'
  | 'removed'
  | 'error'

const props = defineProps<{
  action: 'add' | 'remove'
  status?: ActionStatus
}>()

const emit = defineEmits<{
  activate: []
}>()

const isDisabled = computed(() =>
  props.status === 'adding' || props.status === 'added' || props.status === 'already-added' ||
  props.status === 'removing' || props.status === 'removed',
)

const label = computed(() => {
  if (props.action === 'add') {
    if (props.status === 'adding') return 'Toevoegen...'
    if (props.status === 'added') return 'Toegevoegd aan leeslijst'
    if (props.status === 'already-added') return 'Staat al op je leeslijst'
    if (props.status === 'error') return 'Mislukt, probeer opnieuw'
    return 'Zet op leeslijst'
  }

  if (props.status === 'removing') return 'Verwijderen...'
  if (props.status === 'removed') return 'Verwijderd uit leeslijst'
  if (props.status === 'error') return 'Mislukt, probeer opnieuw'
  return 'Verwijder uit leeslijst'
})
</script>

<template>
  <button class="reading-list-button" :class="{
    'is-added': status === 'added',
    'is-already-added': status === 'already-added',
    'is-remove': action === 'remove',
    'is-removed': status === 'removed',
    'is-error': status === 'error',
  }" type="button" :disabled="isDisabled" @click.stop="emit('activate')">
    <Trash2 v-if="action === 'remove' && status !== 'removed'" :size="16" aria-hidden="true" />
    <span v-else-if="status === 'added' || status === 'removed'" aria-hidden="true">&#10003;</span>
    <span aria-live="polite">{{ label }}</span>
  </button>
</template>

<style scoped>
.reading-list-button {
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

.reading-list-button:hover:not(:disabled) {
  background: #225c49;
}

.reading-list-button:focus-visible {
  outline: 3px solid #8ba77d;
  outline-offset: 3px;
}

.reading-list-button:disabled {
  cursor: default;
}

.reading-list-button.is-added,
.reading-list-button.is-removed {
  border-color: #8ba77d;
  background: #e4efdc;
  color: #174537;
}

.reading-list-button.is-already-added {
  border-color: #aeb8aa;
  background: #eef0e9;
  color: #435349;
}

.reading-list-button.is-remove {
  border-color: #a74e37;
  background: transparent;
  color: #873d2c;
}

.reading-list-button.is-remove:hover:not(:disabled) {
  background: #f4e8e1;
}

.reading-list-button.is-remove.is-removed {
  border-color: #8ba77d;
  background: #e4efdc;
  color: #174537;
}

.reading-list-button.is-error {
  border-color: #a74e37;
  background: transparent;
  color: #873d2c;
}
</style>
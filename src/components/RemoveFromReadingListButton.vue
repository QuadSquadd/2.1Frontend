<script setup lang="ts">
import { computed } from 'vue'
import { Trash2 } from '@lucide/vue'

const props = defineProps<{
  status?: 'removing' | 'removed' | 'error'
}>()

const emit = defineEmits<{
  activate: []
}>()

const isDisabled = computed(() => props.status === 'removing' || props.status === 'removed')

const label = computed(() => {
  if (props.status === 'removing') return 'Verwijderen...'
  if (props.status === 'removed') return 'Verwijderd uit leeslijst'
  if (props.status === 'error') return 'Mislukt, probeer opnieuw'
  return 'Verwijder uit leeslijst'
})
</script>

<template>
  <button
class="remove-button" :class="{
    'is-removed': status === 'removed',
    'is-error': status === 'error',
  }" type="button" :disabled="isDisabled" @click.stop="emit('activate')">
    <span v-if="status === 'removed'" aria-hidden="true">&#10003;</span>
    <Trash2 v-else :size="16" aria-hidden="true" />
    <span aria-live="polite">{{ label }}</span>
  </button>
</template>

<style scoped>
.remove-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid #a74e37;
  border-radius: 3px;
  background: transparent;
  color: #873d2c;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.remove-button:hover:not(:disabled) {
  background: #f4e8e1;
}

.remove-button:focus-visible {
  outline: 3px solid #8ba77d;
  outline-offset: 3px;
}

.remove-button:disabled {
  cursor: default;
}

.remove-button.is-removed {
  border-color: #8ba77d;
  background: #e4efdc;
  color: #174537;
}
</style>

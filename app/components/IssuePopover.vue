<script setup lang="ts">
import type { Issue } from '~/engine/types'

defineProps<{ issue: Issue, sheet: boolean }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLElement>()
defineExpose({ el })
</script>

<template>
  <Teleport to="body" :disabled="!sheet">
    <div v-if="sheet" class="sheet-backdrop" @click="emit('close')" />
    <div
      ref="el"
      class="popover"
      :class="{ 'popover--sheet': sheet }"
      role="dialog"
      aria-modal="false"
      :aria-label="issue.title"
    >
      <span v-if="sheet" class="popover__grip" aria-hidden="true" />
      <IssueDetails :issue="issue" closable @close="emit('close')" />
    </div>
  </Teleport>
</template>

<style scoped>
.popover {
  position: absolute;
  z-index: 30;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  animation: pop-in 0.18s var(--ease);
}

.popover--sheet {
  position: fixed;
  z-index: 60;
  left: 0;
  right: 0;
  bottom: 0;
  top: auto;
  width: auto;
  max-height: 75dvh;
  overflow: auto;
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  border-bottom: none;
  padding-bottom: env(safe-area-inset-bottom);
  animation: sheet-in 0.26s var(--ease);
}

.popover__grip {
  display: block;
  width: 40px;
  height: 4px;
  margin: 8px auto 0;
  border-radius: 4px;
  background: var(--border-strong);
}

.sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 59;
  background: rgba(10, 18, 30, 0.3);
  animation: fade-in 0.2s ease;
}
</style>

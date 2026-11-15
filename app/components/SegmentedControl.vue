<script setup lang="ts" generic="T extends string">
defineProps<{ options: { value: T, label: string, icon?: string }[], label: string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      class="segmented__item"
      :aria-checked="model === o.value"
      @click="model = o.value"
    >
      <AppIcon v-if="o.icon" :name="o.icon as any" :size="16" />
      {{ o.label }}
    </button>
  </div>
</template>

<style scoped>
.segmented {
  display: grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: var(--surface-3);
}

.segmented__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--text-2);
  font-size: 13.5px;
  font-weight: 550;
  transition: background-color 0.15s, color 0.15s, box-shadow 0.15s;
}

.segmented__item[aria-checked="true"] {
  background: var(--surface);
  color: var(--primary);
  box-shadow: var(--shadow-sm);
}
</style>

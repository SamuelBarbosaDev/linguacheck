<script setup lang="ts">
defineProps<{ label: string, description?: string }>()
const model = defineModel<boolean>({ required: true })
const id = useId()
</script>

<template>
  <div class="switch-field">
    <div class="switch-field__text">
      <label :for="id" class="switch-field__label">{{ label }}</label>
      <p v-if="description" class="switch-field__desc">
        {{ description }}
      </p>
    </div>
    <button
      :id="id"
      type="button"
      role="switch"
      class="switch"
      :aria-checked="model"
      @click="model = !model"
    >
      <span class="switch__thumb" />
    </button>
  </div>
</template>

<style scoped>
.switch-field {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.switch-field__label {
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.switch-field__desc {
  margin-top: 2px;
  font-size: 13px;
  color: var(--muted);
}

.switch {
  position: relative;
  flex: none;
  width: 44px;
  height: 26px;
  margin-top: 2px;
  padding: 0;
  border: none;
  border-radius: 13px;
  background: var(--border-strong);
  transition: background-color 0.2s;
}

.switch[aria-checked="true"] {
  background: var(--primary);
}

.switch__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s var(--ease);
}

.switch[aria-checked="true"] .switch__thumb {
  transform: translateX(18px);
}
</style>

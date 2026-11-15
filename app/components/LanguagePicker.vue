<script setup lang="ts">
/**
 * Seletor de idioma com <select> nativo: usa o seletor do sistema no
 * celular e é acessível por teclado e leitores de tela.
 */
import { LANGUAGE_LIST, VARIANTS } from '~/engine/languages'
import type { VariantCode } from '~/engine/types'

const review = useReview()

const value = computed({
  get: () => review.settings.value.language,
  set: (v: 'auto' | VariantCode) => review.setLanguage(v),
})

const autoLabel = computed(() => {
  const v = VARIANTS[review.variant.value]
  return review.lastDetection.value ? `Automático · ${v.label}` : 'Detectar automaticamente'
})

const display = computed(() => {
  const v = VARIANTS[review.variant.value]
  return { short: v.short, name: v.label, auto: review.settings.value.language === 'auto' }
})
</script>

<template>
  <label class="picker">
    <span class="sr-only">Idioma do texto</span>
    <AppIcon name="globe" :size="18" class="picker__icon" />
    <span class="picker__text" aria-hidden="true">
      <span v-if="display.auto" class="picker__auto">Auto</span>
      <span class="picker__name">{{ display.name }}</span>
      <span class="picker__short">{{ display.short }}</span>
    </span>
    <AppIcon name="chevron-down" :size="16" class="picker__chevron" />
    <select v-model="value" class="picker__select">
      <option value="auto">{{ autoLabel }}</option>
      <optgroup v-for="lang in LANGUAGE_LIST" :key="lang.code" :label="lang.label">
        <option v-for="v in lang.variants" :key="v.code" :value="v.code">
          {{ v.label }}
        </option>
      </optgroup>
    </select>
  </label>
</template>

<style scoped>
.picker {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  max-width: 100%;
  padding: 0 10px 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  font-weight: 550;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.picker:hover {
  border-color: var(--border-strong);
}

.picker:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft-2);
}

.picker__icon {
  color: var(--primary);
}

.picker__text {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
}

.picker__auto {
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.picker__name {
  display: none;
  overflow: hidden;
  text-overflow: ellipsis;
}

.picker__chevron {
  color: var(--muted);
}

.picker__select {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
  appearance: none;
}

@media (min-width: 560px) {
  .picker__name {
    display: inline;
  }

  .picker__short {
    display: none;
  }
}
</style>

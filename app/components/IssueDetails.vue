<script setup lang="ts">
import type { Issue } from '~/engine/types'
import { CATEGORY_LABELS } from '~/composables/useReview'

const props = defineProps<{ issue: Issue, closable?: boolean, compact?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const review = useReview()

watch(() => props.issue.id, () => {
  if (props.issue.pendingSuggestions) review.loadSuggestions(props.issue)
}, { immediate: true })

/** Só faz sentido para erros de dicionário (não para maiúsculas, por exemplo). */
const canAddToDictionary = computed(() =>
  props.issue.category === 'spelling'
  && /^[\p{L}\p{M}'’-]+$/u.test(props.issue.text)
  && !/CASE|CASING|CAPITAL|UPPERCASE|SENTENCE_START/i.test(props.issue.ruleId),
)

function label(replacement: string): string {
  if (replacement === '') return 'Remover'
  if (!replacement.trim()) return 'Espaço simples'
  return replacement.replace(/^ +| +$/g, m => '␣'.repeat(m.length))
}

function ariaLabel(replacement: string): string {
  if (replacement === '') return `Remover “${props.issue.text.trim()}”`
  if (!replacement.trim()) return 'Substituir por um espaço simples'
  return `Substituir por “${replacement}”`
}

const sourceLabel = computed(() => (props.issue.source === 'languagetool' ? 'LanguageTool' : 'Regra local'))
const shownReplacements = computed(() => props.issue.replacements.slice(0, props.compact ? 4 : 6))
</script>

<template>
  <div class="details" :class="`cat-${issue.category}`">
    <div class="details__head">
      <span class="details__cat">
        <span class="details__dot" aria-hidden="true" />
        {{ CATEGORY_LABELS[issue.category] }}
      </span>
      <button v-if="closable" type="button" class="btn btn--ghost btn--icon btn--sm details__close" aria-label="Fechar" @click="emit('close')">
        <AppIcon name="x" :size="16" />
      </button>
    </div>

    <h3 class="details__title">
      {{ issue.title }}
    </h3>
    <p class="details__msg">
      {{ issue.message }}
    </p>

    <div class="details__suggestions">
      <template v-if="issue.pendingSuggestions">
        <span class="details__hint"><span class="spinner" /> Buscando sugestões…</span>
      </template>
      <template v-else-if="shownReplacements.length">
        <button
          v-for="(r, index) in shownReplacements"
          :key="`${r}-${index}`"
          type="button"
          class="suggestion"
          :class="{ 'suggestion--primary': index === 0 }"
          :aria-label="ariaLabel(r)"
          @click="review.applySuggestion(issue, r)"
        >
          {{ label(r) }}
        </button>
      </template>
      <span v-else class="details__hint">Sem sugestão automática — revise o trecho.</span>
    </div>

    <div class="details__actions">
      <button type="button" class="btn btn--ghost btn--sm" @click="review.ignore(issue)">
        <AppIcon name="eye-off" :size="16" /> Ignorar
      </button>
      <button v-if="canAddToDictionary" type="button" class="btn btn--ghost btn--sm" @click="review.addToDictionary(issue)">
        <AppIcon name="book-plus" :size="16" /> Adicionar ao dicionário
      </button>
      <a v-if="issue.url" :href="issue.url" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">
        <AppIcon name="external" :size="15" /> Saiba mais
      </a>
      <span class="details__source" :title="`Regra: ${issue.ruleId}`">{{ sourceLabel }}</span>
    </div>
  </div>
</template>

<style scoped>
.details {
  padding: 14px 16px 10px;
}

.details__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 24px;
}

.details__cat {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--cat);
}

.details__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--cat);
}

.details__close {
  margin: -6px -8px -6px 0;
}

.details__title {
  margin-top: 6px;
  font-size: 15.5px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.details__msg {
  margin-top: 4px;
  font-size: 14px;
  color: var(--text-2);
  line-height: 1.55;
}

.details__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.suggestion {
  min-height: 36px;
  max-width: 100%;
  padding: 6px 14px;
  border: 1px solid var(--primary-soft-2);
  border-radius: 9px;
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 600;
  font-size: 14.5px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  text-align: left;
  transition: background-color 0.15s, transform 0.1s, box-shadow 0.15s;
}

.suggestion:hover {
  background: var(--primary-soft-2);
}

.suggestion:active {
  transform: translateY(1px);
}

.suggestion--primary {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--on-primary);
}

.suggestion--primary:hover {
  background: var(--primary-hover);
}

.details__hint {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--muted);
}

.details__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  margin: 10px -8px 0;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.details__actions .btn {
  color: var(--text-2);
  text-decoration: none;
}

.details__source {
  margin-left: auto;
  padding: 0 8px;
  font-size: 11.5px;
  color: var(--muted);
}
</style>

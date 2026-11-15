<script setup lang="ts">
import { CATEGORY_LABELS } from '~/composables/useReview'
import type { Issue } from '~/engine/types'

const review = useReview()

function snippet(issue: Issue) {
  const text = review.text.value
  const lineStart = text.lastIndexOf('\n', issue.offset - 1) + 1
  const nl = text.indexOf('\n', issue.offset + issue.length)
  const lineEnd = nl === -1 ? text.length : nl
  const startCut = Math.max(lineStart, issue.offset - 28)
  const endCut = Math.min(lineEnd, issue.offset + issue.length + 28)
  let before = text.slice(startCut, issue.offset)
  let after = text.slice(issue.offset + issue.length, endCut)
  if (startCut > lineStart) before = `…${before.replace(/^\S*\s/, '')}`
  if (endCut < lineEnd) after = `${after.replace(/\s\S*$/, '')}…`
  const target = issue.length > 60 ? `${issue.text.slice(0, 40)}…` : issue.text
  return { before, target, after }
}

function toggle(issue: Issue) {
  review.focusIssue(review.activeId.value === issue.id && review.activeSource.value === 'list' ? null : issue.id, 'list')
}

function preview(r: string | undefined) {
  if (r === undefined) return ''
  if (r === '') return '(remover)'
  if (!r.trim()) return '(espaço)'
  return r
}

const itemRefs = ref<Record<string, HTMLElement | null>>({})

// Ao clicar num trecho no editor (desktop), destaca o item correspondente.
watch(() => review.activeId.value, async (id) => {
  if (!id || review.activeSource.value !== 'editor') return
  await nextTick()
  const el = itemRefs.value[id]
  if (el && window.matchMedia('(min-width: 1024px)').matches) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})
</script>

<template>
  <section class="issues" aria-labelledby="issues-title">
    <div class="issues__head">
      <h2 id="issues-title" class="issues__title">
        {{ review.filter.value ? CATEGORY_LABELS[review.filter.value] : 'Sugestões' }}
      </h2>
      <div v-if="review.listIssues.value.length > 1" class="issues__nav">
        <button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="Problema anterior" title="Anterior (Alt+↑)" @click="review.stepIssue(-1)">
          <AppIcon name="chevron-up" :size="18" />
        </button>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="Próximo problema" title="Próximo (Alt+↓)" @click="review.stepIssue(1)">
          <AppIcon name="chevron-down" :size="18" />
        </button>
      </div>
    </div>

    <div v-if="review.isEmpty.value" class="empty">
      <AppIcon name="file-text" :size="28" />
      <p class="empty__title">
        Nada para revisar ainda
      </p>
      <p class="empty__text">
        Escreva ou cole um texto no editor. As sugestões aparecem aqui automaticamente.
      </p>
    </div>

    <div v-else-if="review.running.value && !review.issues.value.length" class="issues__loading" aria-hidden="true">
      <div v-for="n in 3" :key="n" class="skeleton" />
    </div>

    <div v-else-if="!review.listIssues.value.length" class="empty empty--ok">
      <AppIcon name="check" :size="28" />
      <p class="empty__title">
        {{ review.filter.value ? 'Nada nesta categoria' : 'Tudo certo por aqui!' }}
      </p>
      <p class="empty__text">
        {{ review.filter.value ? 'Escolha outra categoria no resumo.' : 'Não encontramos problemas no texto.' }}
      </p>
    </div>

    <TransitionGroup v-else tag="ul" name="list" class="issues__list">
      <li
        v-for="issue in review.listIssues.value"
        :key="issue.id"
        :ref="(el) => { itemRefs[issue.id] = el as HTMLElement | null }"
        class="item"
        :class="[`cat-${issue.category}`, { 'item--active': review.activeId.value === issue.id }]"
      >
        <button
          type="button"
          class="item__head"
          :aria-expanded="review.activeId.value === issue.id"
          @click="toggle(issue)"
        >
          <span class="item__bar" aria-hidden="true" />
          <span class="item__main">
            <span class="item__title">{{ issue.title }}</span>
            <span class="item__snippet">
              <span class="item__ctx">{{ snippet(issue).before }}</span><span class="item__target">{{ snippet(issue).target }}</span><template v-if="issue.replacements.length && issue.length <= 60"><AppIcon name="arrow-right" :size="13" class="item__arrow" /><span class="item__fix">{{ preview(issue.replacements[0]) }}</span></template><span class="item__ctx">{{ snippet(issue).after }}</span>
            </span>
          </span>
        </button>
        <div v-if="review.activeId.value === issue.id" class="item__body">
          <IssueDetails :issue="issue" compact />
        </div>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.issues__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  margin-bottom: 8px;
}

.issues__title {
  font-size: 14px;
  font-weight: 650;
  color: var(--text-2);
}

.issues__nav {
  display: flex;
  gap: 2px;
}

.issues__list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  position: relative;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  overflow: hidden;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.item:hover {
  border-color: var(--border-strong);
}

.item--active {
  border-color: color-mix(in srgb, var(--cat) 50%, var(--border));
  box-shadow: var(--shadow);
}

.item__head {
  display: flex;
  gap: 12px;
  width: 100%;
  padding: 11px 14px 11px 12px;
  border: none;
  background: transparent;
  text-align: left;
}

.item__bar {
  flex: none;
  width: 3px;
  border-radius: 3px;
  background: var(--cat);
}

.item__main {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.item__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.item__snippet {
  font-size: 13.5px;
  color: var(--muted);
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.item__target {
  color: var(--text);
  text-decoration: line-through;
  text-decoration-color: var(--cat);
  text-decoration-thickness: 2px;
  white-space: pre-wrap;
  background: color-mix(in srgb, var(--cat) 10%, transparent);
  border-radius: 3px;
  padding: 0 1px;
}

.item--active .item__target,
.item__target:only-child {
  text-decoration: none;
}

.item__arrow {
  display: inline-block;
  vertical-align: -1px;
  margin: 0 4px;
  color: var(--muted);
}

.item__fix {
  color: var(--success);
  font-weight: 600;
  white-space: pre-wrap;
}

.item__body {
  border-top: 1px solid var(--border);
  animation: fade-in 0.18s ease;
}

.item__body :deep(.details) {
  padding-top: 10px;
}

.item__body :deep(.details__head),
.item__body :deep(.details__title) {
  display: none;
}

.empty {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 28px 16px;
  border: 1px dashed var(--border-strong);
  border-radius: 14px;
  color: var(--muted);
  text-align: center;
}

.empty--ok {
  color: var(--success);
  border-style: solid;
  border-color: color-mix(in srgb, var(--success) 25%, var(--border));
  background: var(--success-soft);
}

.empty__title {
  margin-top: 6px;
  font-weight: 650;
  color: var(--text);
}

.empty__text {
  max-width: 280px;
  font-size: 13.5px;
  color: var(--muted);
}

.issues__loading {
  display: grid;
  gap: 8px;
}

.skeleton {
  height: 64px;
  border-radius: 12px;
  background: linear-gradient(90deg, var(--surface-3) 0%, var(--surface-2) 50%, var(--surface-3) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

@keyframes shimmer {
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
}

.list-enter-active,
.list-leave-active {
  transition: opacity 0.2s, transform 0.2s var(--ease);
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(8px);
}
</style>

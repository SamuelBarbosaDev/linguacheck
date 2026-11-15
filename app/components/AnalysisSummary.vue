<script setup lang="ts">
import { CATEGORIES, CATEGORY_LABELS } from '~/composables/useReview'
import type { IssueCategory } from '~/engine/types'

const review = useReview()

function toggle(category: IssueCategory) {
  review.filter.value = review.filter.value === category ? null : category
}

const total = computed(() => review.issues.value.length)
</script>

<template>
  <section class="summary" aria-labelledby="summary-title">
    <div class="summary__head">
      <h2 id="summary-title" class="summary__title">
        Resumo da análise
      </h2>
      <span class="summary__total" aria-live="polite">
        <template v-if="review.isEmpty.value">—</template>
        <template v-else>{{ total }} {{ total === 1 ? 'item' : 'itens' }}</template>
      </span>
    </div>
    <div class="summary__grid" role="group" aria-label="Filtrar por categoria">
      <button
        v-for="c in CATEGORIES"
        :key="c"
        type="button"
        class="chip"
        :class="[`cat-${c}`, { 'chip--active': review.filter.value === c, 'chip--muted': review.filter.value && review.filter.value !== c }]"
        :aria-pressed="review.filter.value === c"
        @click="toggle(c)"
      >
        <span class="chip__count">{{ review.counts.value[c] }}</span>
        <span class="chip__label"><span class="chip__dot" aria-hidden="true" />{{ CATEGORY_LABELS[c] }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.summary__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.summary__title {
  font-size: 14px;
  font-weight: 650;
  color: var(--text-2);
}

.summary__total {
  font-size: 13px;
  color: var(--muted);
}

.summary__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.chip {
  display: grid;
  gap: 2px;
  justify-items: start;
  padding: 10px 10px 9px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  text-align: left;
  transition: border-color 0.15s, background-color 0.15s, opacity 0.15s, box-shadow 0.15s;
}

.chip:hover {
  border-color: color-mix(in srgb, var(--cat) 45%, var(--border));
}

.chip--active {
  border-color: var(--cat);
  background: color-mix(in srgb, var(--cat) 8%, var(--surface));
  box-shadow: 0 0 0 1px var(--cat) inset;
}

.chip--muted {
  opacity: 0.55;
}

.chip__count {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--text);
}

.chip__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  font-size: 12px;
  font-weight: 550;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip__dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: var(--cat);
}

@media (max-width: 479px), (min-width: 1024px) {
  .summary__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chip {
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
  }

  .chip__count {
    font-size: 20px;
  }
}
</style>

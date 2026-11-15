<script setup lang="ts">
import type { ReadabilityLevel } from '~/engine/text/readability'

const review = useReview()
const s = computed(() => review.stats.value)
const nf = new Intl.NumberFormat('pt-BR')

const LEVELS: Record<ReadabilityLevel, { label: string, tone: string }> = {
  'very-easy': { label: 'Muito fácil', tone: 'good' },
  'easy': { label: 'Fácil', tone: 'good' },
  'fairly-easy': { label: 'Razoavelmente fácil', tone: 'good' },
  'standard': { label: 'Padrão', tone: 'mid' },
  'fairly-difficult': { label: 'Razoavelmente difícil', tone: 'mid' },
  'difficult': { label: 'Difícil', tone: 'bad' },
  'very-difficult': { label: 'Muito difícil', tone: 'bad' },
}

const readingTime = computed(() => {
  const sec = s.value.readingTime
  if (sec < 60) return sec <= 0 ? '0 s' : `${sec} s`
  const min = Math.round(sec / 60)
  return `${min} min`
})

const level = computed(() => (s.value.readability ? LEVELS[s.value.readability.level] : null))
</script>

<template>
  <section class="stats" aria-labelledby="stats-title">
    <h2 id="stats-title" class="stats__title">
      Estatísticas do texto
    </h2>
    <dl class="stats__grid">
      <div class="stat">
        <dt>Palavras</dt>
        <dd>{{ nf.format(s.words) }}</dd>
      </div>
      <div class="stat">
        <dt>Caracteres</dt>
        <dd>{{ nf.format(s.characters) }}</dd>
      </div>
      <div class="stat">
        <dt>Frases</dt>
        <dd>{{ nf.format(s.sentences) }}</dd>
      </div>
      <div class="stat">
        <dt>Leitura</dt>
        <dd>{{ readingTime }}</dd>
      </div>
    </dl>

    <div class="read">
      <div class="read__head">
        <span class="read__label">Legibilidade</span>
        <span v-if="s.readability && level" class="read__value" :class="`read__value--${level.tone}`">
          {{ s.readability.score }} · {{ level.label }}
        </span>
        <span v-else class="read__value read__value--none">mín. 30 palavras</span>
      </div>
      <div class="meter" role="meter" :aria-valuenow="s.readability?.score ?? 0" aria-valuemin="0" aria-valuemax="100" aria-label="Índice de legibilidade">
        <span class="meter__fill" :style="{ width: `${s.readability?.score ?? 0}%` }" :class="level ? `meter__fill--${level.tone}` : ''" />
      </div>
      <p class="read__meta">
        <template v-if="s.readability">
          {{ s.readability.formula }} · média de {{ s.avgWordsPerSentence.toLocaleString('pt-BR') }} palavras por frase
        </template>
        <template v-else>
          Índice calculado para textos com pelo menos 30 palavras.
        </template>
      </p>
    </div>
  </section>
</template>

<style scoped>
.stats__title {
  font-size: 14px;
  font-weight: 650;
  color: var(--text-2);
  margin-bottom: 10px;
}

.stats__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}

.stat {
  padding: 10px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.stat dt {
  font-size: 12px;
  color: var(--muted);
}

.stat dd {
  margin: 2px 0 0;
  font-size: 16px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.read {
  margin-top: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.read__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
}

.read__label {
  color: var(--muted);
}

.read__value {
  font-weight: 650;
}

.read__value--good { color: var(--success); }
.read__value--mid { color: var(--warning); }
.read__value--bad { color: var(--danger); }
.read__value--none { color: var(--muted); font-weight: 500; }

.meter {
  height: 6px;
  margin-top: 8px;
  border-radius: 6px;
  background: var(--surface-3);
  overflow: hidden;
}

.meter__fill {
  display: block;
  height: 100%;
  border-radius: 6px;
  background: var(--muted);
  transition: width 0.4s var(--ease);
}

.meter__fill--good { background: var(--success); }
.meter__fill--mid { background: var(--warning); }
.meter__fill--bad { background: var(--danger); }

.read__meta {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 380px) {
  .stats__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

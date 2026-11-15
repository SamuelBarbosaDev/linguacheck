<script setup lang="ts">
/**
 * Comparação "original × revisado" com diferenças destacadas por palavra.
 * - Alterações: texto antes da primeira correção aplicada × texto atual.
 * - Prévia: texto atual × texto com todas as sugestões aplicadas.
 */
import { diffWordsWithSpace } from 'diff'

const open = defineModel<boolean>('open', { required: true })
const review = useReview()
const tab = ref<'changes' | 'preview'>('changes')

watch(open, (v) => {
  if (v) tab.value = review.baseline.value !== null && review.baseline.value !== review.text.value ? 'changes' : 'preview'
})

const pair = computed(() => {
  if (tab.value === 'changes') {
    return { before: review.baseline.value ?? review.text.value, after: review.text.value }
  }
  return { before: review.text.value, after: review.previewAll() }
})

const parts = computed(() => (open.value ? diffWordsWithSpace(pair.value.before, pair.value.after) : []))
const changed = computed(() => parts.value.filter(p => p.added || p.removed).length)
const hasChanges = computed(() => pair.value.before !== pair.value.after)

const tabs = [
  { value: 'changes' as const, label: 'Alterações feitas' },
  { value: 'preview' as const, label: 'Prévia com sugestões' },
]
</script>

<template>
  <BaseDialog v-model:open="open" title="Original × revisado" size="lg">
    <SegmentedControl v-model="tab" :options="tabs" label="Tipo de comparação" />

    <p class="hint">
      <template v-if="tab === 'changes'">
        Diferenças entre o texto antes das correções e o texto atual.
      </template>
      <template v-else>
        Como o texto ficará se você aplicar a primeira sugestão de cada problema.
      </template>
    </p>

    <div v-if="!hasChanges" class="empty">
      <AppIcon name="compare" :size="28" />
      <p v-if="tab === 'changes'">
        Nenhuma correção foi aplicada ainda.
      </p>
      <p v-else>
        Não há sugestões automáticas para aplicar.
      </p>
    </div>

    <template v-else>
      <div class="legend">
        <span class="legend__item"><span class="del">removido</span></span>
        <span class="legend__item"><span class="ins">adicionado</span></span>
        <span class="legend__count">{{ changed }} {{ changed === 1 ? 'trecho alterado' : 'trechos alterados' }}</span>
      </div>
      <div class="diff" tabindex="0" aria-label="Texto com diferenças destacadas">
        <template v-for="(p, i) in parts" :key="i">
          <del v-if="p.removed" class="del">{{ p.value }}</del><ins v-else-if="p.added" class="ins">{{ p.value }}</ins><span v-else>{{ p.value }}</span>
        </template>
      </div>
    </template>

    <template #footer>
      <template v-if="tab === 'changes'">
        <button v-if="review.baseline.value !== null && hasChanges" type="button" class="btn btn--ghost" @click="review.copy(review.baseline.value!)">
          <AppIcon name="copy" :size="16" /> Copiar original
        </button>
        <button v-if="review.baseline.value !== null && hasChanges" type="button" class="btn btn--danger" @click="review.restoreOriginal(); open = false">
          Restaurar original
        </button>
        <button type="button" class="btn btn--primary" :disabled="review.isEmpty.value" @click="review.copy()">
          <AppIcon name="copy" :size="16" /> Copiar revisado
        </button>
      </template>
      <template v-else>
        <button type="button" class="btn btn--ghost" :disabled="!hasChanges" @click="review.copy(pair.after)">
          <AppIcon name="copy" :size="16" /> Copiar prévia
        </button>
        <button type="button" class="btn btn--primary" :disabled="!hasChanges" @click="review.applyAll(); open = false">
          <AppIcon name="wand" :size="16" /> Aplicar todas
        </button>
      </template>
    </template>
  </BaseDialog>
</template>

<style scoped>
.hint {
  margin: 12px 0;
  font-size: 13.5px;
  color: var(--muted);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 12.5px;
}

.legend__count {
  margin-left: auto;
  color: var(--muted);
}

.diff {
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-2);
  font-size: 15.5px;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  max-height: 55dvh;
  overflow: auto;
}

.del {
  color: var(--danger);
  background: var(--danger-soft);
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
  border-radius: 3px;
  padding: 0 1px;
}

.ins {
  color: var(--success);
  background: var(--success-soft);
  text-decoration: none;
  border-radius: 3px;
  padding: 0 1px;
  font-weight: 550;
}

.empty {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 36px 16px;
  color: var(--muted);
  text-align: center;
}
</style>

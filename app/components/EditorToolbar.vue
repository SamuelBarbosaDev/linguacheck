<script setup lang="ts">
const review = useReview()
const emit = defineEmits<{ compare: [] }>()

const remoteLabel = computed(() => {
  const r = review.remote.value
  if (review.settings.value.engine === 'local') return null
  if (r.status === 'error') {
    switch (r.code) {
      case 'offline': return 'Sem conexão: usando apenas a revisão local'
      case 'rate-limit': return 'Limite do LanguageTool atingido: revisão local ativa, nova tentativa em instantes'
      case 'too-long': return 'Texto longo: revisão local ativa'
      case 'timeout': return 'LanguageTool lento: revisão local ativa'
      default: return 'LanguageTool indisponível: revisão local ativa'
    }
  }
  return null
})

const status = computed(() => {
  if (review.isEmpty.value) return { tone: 'idle', text: 'Pronto para revisar' }
  if (review.tooLong.value) return { tone: 'error', text: 'Texto acima do limite' }
  if (review.lastError.value) return { tone: 'error', text: 'Erro na verificação' }
  if (review.running.value) {
    if (review.dictionary.value === 'loading') return { tone: 'busy', text: 'Carregando dicionário…' }
    return { tone: 'busy', text: 'Verificando…' }
  }
  if (review.stale.value) return { tone: 'idle', text: review.settings.value.autoCheck ? 'Aguardando…' : 'Alterações não verificadas' }
  const total = review.issues.value.length
  if (remoteLabel.value) return { tone: 'warn', text: remoteLabel.value }
  return total === 0
    ? { tone: 'ok', text: 'Nenhum problema encontrado' }
    : { tone: 'ok', text: `${total} ${total === 1 ? 'sugestão' : 'sugestões'}` }
})

const engineLabel = computed(() => {
  if (review.settings.value.engine === 'local') return 'Revisão local'
  return review.remote.value.status === 'ok' ? 'LanguageTool + regras locais' : 'Regras locais'
})
</script>

<template>
  <div class="toolbar" role="toolbar" aria-label="Ações do editor">
    <div class="toolbar__group">
      <button type="button" class="btn btn--ghost btn--icon" :disabled="!review.canUndo.value" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" @click="review.undo()">
        <AppIcon name="undo" />
      </button>
      <button type="button" class="btn btn--ghost btn--icon" :disabled="!review.canRedo.value" aria-label="Refazer" title="Refazer (Ctrl+Y)" @click="review.redo()">
        <AppIcon name="redo" />
      </button>
      <span class="toolbar__sep" aria-hidden="true" />
      <button type="button" class="btn btn--ghost btn--icon" :disabled="review.isEmpty.value" aria-label="Copiar texto" title="Copiar texto" @click="review.copy()">
        <AppIcon name="copy" />
      </button>
      <button type="button" class="btn btn--ghost btn--icon" :disabled="review.isEmpty.value" aria-label="Comparar original e revisado" title="Original × revisado" @click="emit('compare')">
        <AppIcon name="compare" />
      </button>
      <button type="button" class="btn btn--ghost btn--icon" :disabled="review.isEmpty.value" aria-label="Limpar editor" title="Limpar editor" @click="review.clear()">
        <AppIcon name="trash" />
      </button>
    </div>

    <div class="toolbar__status" :class="`toolbar__status--${status.tone}`" :title="engineLabel">
      <span v-if="status.tone === 'busy'" class="spinner" aria-hidden="true" />
      <AppIcon v-else-if="status.tone === 'ok'" name="check" :size="16" />
      <AppIcon v-else-if="status.tone === 'warn'" name="wifi-off" :size="16" />
      <AppIcon v-else-if="status.tone === 'error'" name="alert" :size="16" />
      <span class="toolbar__status-text">{{ status.text }}</span>
    </div>

    <div class="toolbar__group toolbar__group--end">
      <button
        v-if="!review.settings.value.autoCheck || review.lastError.value"
        type="button"
        class="btn btn--soft"
        :disabled="review.isEmpty.value || review.running.value"
        @click="review.runCheck()"
      >
        <AppIcon name="refresh" :size="18" />
        <span>Verificar</span>
      </button>
      <button
        type="button"
        class="btn btn--primary"
        :disabled="review.fixableCount.value === 0"
        title="Aplicar a primeira sugestão de cada problema"
        @click="review.applyAll()"
      >
        <AppIcon name="wand" :size="18" />
        <span>Corrigir tudo</span>
        <span v-if="review.fixableCount.value" class="toolbar__count">{{ review.fixableCount.value }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  padding: 8px 10px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(8px);
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
}

.toolbar__group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.toolbar__group--end {
  margin-left: auto;
  gap: 8px;
}

.toolbar__sep {
  width: 1px;
  height: 20px;
  margin: 0 4px;
  background: var(--border);
}

.toolbar__status {
  order: 3;
  flex-basis: 100%;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 2px 6px 4px;
  font-size: 13px;
  color: var(--muted);
  min-width: 0;
}

.toolbar__status-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toolbar__status--ok {
  color: var(--success);
}

.toolbar__status--busy {
  color: var(--primary);
}

.toolbar__status--warn {
  color: var(--warning);
}

.toolbar__status--error {
  color: var(--danger);
}

.toolbar__count {
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  display: inline-grid;
  place-items: center;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.22);
  font-size: 12.5px;
  font-weight: 700;
}

@media (min-width: 640px) {
  .toolbar {
    flex-wrap: nowrap;
    padding: 10px 14px;
  }

  .toolbar__status {
    order: 0;
    flex: 1;
    flex-basis: auto;
    padding: 0 8px;
  }

  .toolbar__group--end {
    margin-left: 0;
  }
}
</style>

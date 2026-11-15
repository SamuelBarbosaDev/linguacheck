<script setup lang="ts">
/**
 * Diálogo modal acessível baseado no elemento nativo <dialog>
 * (foco preso, Esc para fechar). Em telas pequenas vira "bottom sheet".
 */
const props = withDefaults(defineProps<{ title: string, description?: string, size?: 'md' | 'lg' }>(), { size: 'md' })
const open = defineModel<boolean>('open', { required: true })

const dialog = ref<HTMLDialogElement>()
const titleId = useId()
const descId = useId()

watch(open, (value) => {
  const el = dialog.value
  if (!el) return
  if (value && !el.open) el.showModal()
  else if (!value && el.open) el.close()
}, { flush: 'post' })

onMounted(() => {
  if (open.value) dialog.value?.showModal()
})

function onClose() {
  open.value = false
}

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) open.value = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="dialog"
    :class="`dialog--${props.size}`"
    :aria-labelledby="titleId"
    :aria-describedby="description ? descId : undefined"
    @close="onClose"
    @click="onBackdrop"
  >
    <div class="dialog__panel">
      <header class="dialog__header">
        <div>
          <h2 :id="titleId" class="dialog__title">
            {{ title }}
          </h2>
          <p v-if="description" :id="descId" class="dialog__desc">
            {{ description }}
          </p>
        </div>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="Fechar" @click="open = false">
          <AppIcon name="x" :size="18" />
        </button>
      </header>
      <div class="dialog__body">
        <slot v-if="open" />
      </div>
      <footer v-if="$slots.footer" class="dialog__footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--text);
  max-width: none;
  max-height: none;
  width: 100%;
  height: 100%;
  margin: 0;
}

.dialog::backdrop {
  background: rgba(10, 18, 30, 0.45);
  backdrop-filter: blur(2px);
  animation: fade-in 0.2s ease;
}

.dialog[open] {
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.dialog__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 92dvh;
  background: var(--surface);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: var(--shadow-lg);
  animation: sheet-in 0.28s var(--ease);
  padding-bottom: env(safe-area-inset-bottom);
}

.dialog__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 18px 12px 20px;
  border-bottom: 1px solid var(--border);
}

.dialog__title {
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.dialog__desc {
  margin-top: 2px;
  font-size: 13.5px;
  color: var(--muted);
}

.dialog__body {
  padding: 18px 20px 20px;
  overflow: auto;
  overscroll-behavior: contain;
}

.dialog__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px 16px;
  border-top: 1px solid var(--border);
}

@media (min-width: 640px) {
  .dialog[open] {
    align-items: center;
    padding: 24px;
  }

  .dialog__panel {
    max-width: 560px;
    max-height: min(86dvh, 820px);
    border-radius: var(--radius-xl);
    animation: pop-in 0.22s var(--ease);
  }

  .dialog--lg .dialog__panel {
    max-width: 920px;
  }
}
</style>

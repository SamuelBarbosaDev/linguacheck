<script setup lang="ts">
const { toasts, dismiss } = useToast()

function run(id: number, handler: () => void) {
  handler()
  dismiss(id)
}
</script>

<template>
  <div class="toasts" role="region" aria-label="Notificações">
    <TransitionGroup name="toast" tag="ul" class="toasts__list">
      <li v-for="t in toasts" :key="t.id" class="toast" :class="`toast--${t.tone}`" role="status" aria-live="polite">
        <AppIcon v-if="t.tone === 'success'" name="check" :size="18" class="toast__icon" />
        <AppIcon v-else-if="t.tone === 'error'" name="alert" :size="18" class="toast__icon" />
        <span class="toast__msg">{{ t.message }}</span>
        <button v-if="t.action" type="button" class="toast__action" @click="run(t.id, t.action.handler)">
          {{ t.action.label }}
        </button>
        <button type="button" class="toast__close" aria-label="Fechar notificação" @click="dismiss(t.id)">
          <AppIcon name="x" :size="16" />
        </button>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  z-index: 100;
  left: 0;
  right: 0;
  bottom: calc(16px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  pointer-events: none;
  padding-inline: 12px;
}

.toasts__list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  width: 100%;
  max-width: 440px;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px 10px 14px;
  border-radius: 12px;
  background: #142033;
  color: #f2f6fb;
  box-shadow: var(--shadow-lg);
  font-size: 14px;
}

.toast__icon {
  color: #7cc4ff;
}

.toast--success .toast__icon {
  color: #5ad69a;
}

.toast--error .toast__icon {
  color: #ff8a8f;
}

.toast__msg {
  flex: 1;
  min-width: 0;
}

.toast__action {
  border: none;
  background: transparent;
  color: #8cc8ff;
  font-weight: 650;
  padding: 6px 8px;
  border-radius: 8px;
}

.toast__action:hover {
  background: rgba(255, 255, 255, 0.08);
}

.toast__close {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(242, 246, 251, 0.7);
}

.toast__close:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s, transform 0.25s var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (min-width: 1024px) {
  .toasts {
    justify-content: flex-start;
    left: 24px;
    bottom: 24px;
  }
}
</style>

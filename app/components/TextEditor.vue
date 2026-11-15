<script setup lang="ts">
/**
 * Editor com destaques.
 *
 * Usa um <textarea> nativo (digitação, colagem, IME, corretor do teclado
 * móvel e acessibilidade funcionam como esperado) sobre uma camada
 * espelhada que desenha os sublinhados. As duas camadas compartilham
 * exatamente a mesma tipografia e quebra de linha; o textarea cresce
 * com o conteúdo, então não há rolagem interna a sincronizar.
 */
import type { VNode } from 'vue'
import type { Issue, IssueCategory } from '~/engine/types'
import { MAX_CHARS } from '~/composables/useReview'

const review = useReview()
const textarea = ref<HTMLTextAreaElement>()
const wrapper = ref<HTMLElement>()
const backdrop = ref<HTMLElement>()
const popover = ref<{ el: HTMLElement | undefined }>()
const popoverStyle = ref<Record<string, string>>({})
const isSheet = ref(false)
const isCoarse = ref(false)

interface Segment {
  text: string
  issue?: Issue
  wide?: boolean
}

const WIDE_THRESHOLD = 60

/** Divide o texto em trechos com e sem problemas (sobreposições: vence o mais curto). */
const segments = computed<Segment[]>(() => {
  const text = review.text.value
  const issues = review.issues.value.filter(i => i.length > 0 && i.offset + i.length <= text.length)
  if (!issues.length) return [{ text }]
  const points = new Set<number>([0, text.length])
  for (const i of issues) {
    points.add(i.offset)
    points.add(i.offset + i.length)
  }
  const sorted = [...points].sort((a, b) => a - b)
  const out: Segment[] = []
  for (let k = 0; k < sorted.length - 1; k++) {
    const start = sorted[k]!
    const end = sorted[k + 1]!
    if (end <= start) continue
    let best: Issue | undefined
    for (const i of issues) {
      if (i.offset <= start && i.offset + i.length >= end) {
        if (!best || i.length < best.length) best = i
      }
    }
    const chunk = text.slice(start, end)
    const last = out[out.length - 1]
    if (last && last.issue === best) last.text += chunk
    else out.push({ text: chunk, issue: best, wide: best ? best.length > WIDE_THRESHOLD : false })
  }
  return out
})

function Highlights(): (VNode | string)[] {
  const activeId = review.activeId.value
  const nodes: (VNode | string)[] = segments.value.map((seg) => {
    if (!seg.issue) return seg.text
    const cls = ['mark', `cat-${seg.issue.category}`]
    if (seg.wide) cls.push('mark--wide')
    if (seg.issue.id === activeId) cls.push('mark--active')
    return h('mark', { 'class': cls, 'data-issue': seg.issue.id }, seg.text)
  })
  // Uma quebra de linha final precisa de conteúdo para ocupar altura.
  nodes.push('​')
  return nodes
}

/** Problema na posição do cursor (prefere o mais específico). */
function issueAt(pos: number): Issue | undefined {
  let best: Issue | undefined
  for (const i of review.issues.value) {
    if (pos >= i.offset && pos <= i.offset + i.length) {
      if (!best || i.length < best.length) best = i
    }
  }
  return best
}

function resize() {
  const el = textarea.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function onInput(event: Event) {
  const el = event.target as HTMLTextAreaElement
  review.onInput(el.value, el.selectionStart, el.selectionEnd)
  if (review.activeId.value) review.focusIssue(null)
  resize()
}

function onPointerUp() {
  // Espera o navegador posicionar o cursor.
  requestAnimationFrame(() => {
    const el = textarea.value
    if (!el || el.selectionStart !== el.selectionEnd) return
    const issue = issueAt(el.selectionStart)
    review.focusIssue(issue?.id ?? null, 'editor')
  })
}

function onKeydown(event: KeyboardEvent) {
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()
  if (mod && key === 'z' && !event.shiftKey) {
    event.preventDefault()
    review.undo()
  }
  else if (mod && ((key === 'z' && event.shiftKey) || key === 'y')) {
    event.preventDefault()
    review.redo()
  }
  else if (mod && key === 'enter') {
    event.preventDefault()
    review.runCheck()
  }
  else if (key === 'escape' && review.activeId.value) {
    event.preventDefault()
    review.focusIssue(null)
  }
  else if (event.altKey && (key === 'arrowdown' || key === 'arrowup')) {
    event.preventDefault()
    review.stepIssue(key === 'arrowdown' ? 1 : -1)
  }
}

function markElements(id: string): HTMLElement[] {
  if (!backdrop.value) return []
  return [...backdrop.value.querySelectorAll<HTMLElement>(`[data-issue="${CSS.escape(id)}"]`)]
}

const POPOVER_WIDTH = 380

function positionPopover() {
  const issue = review.activeIssue.value
  if (!issue || review.activeSource.value !== 'editor' || !wrapper.value) return
  isSheet.value = window.matchMedia('(max-width: 639px)').matches
  if (isSheet.value) {
    popoverStyle.value = {}
    return
  }
  const marks = markElements(issue.id)
  const first = marks[0]
  if (!first) return
  const wrapRect = wrapper.value.getBoundingClientRect()
  const rects = first.getClientRects()
  const rect = rects[rects.length - 1] ?? first.getBoundingClientRect()
  const width = Math.min(POPOVER_WIDTH, wrapRect.width - 16)
  let left = rect.left - wrapRect.left - 12
  left = Math.max(8, Math.min(left, wrapRect.width - width - 8))
  const top = rect.bottom - wrapRect.top + 8
  popoverStyle.value = { top: `${top}px`, left: `${left}px`, width: `${width}px` }

  // Garante que o cartão fique visível na janela.
  nextTick(() => {
    const el = popover.value?.el
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.bottom > window.innerHeight - 12) {
      window.scrollBy({ top: r.bottom - window.innerHeight + 24, behavior: 'smooth' })
    }
  })
}

watch([() => review.activeId.value, () => review.activeSource.value], async ([id, source]) => {
  if (!id) return
  await nextTick()
  if (source === 'editor') {
    positionPopover()
  }
  else {
    // Seleção pela lista: rola o trecho para a área visível (desktop).
    const mark = markElements(id)[0]
    if (!mark || window.matchMedia('(max-width: 1023px)').matches) return
    const r = mark.getBoundingClientRect()
    if (r.top < 80 || r.bottom > window.innerHeight - 40) mark.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
})

// Aplica seleções pedidas pelo estado (desfazer, aplicar sugestão…).
watch(() => review.selectionRequest.value, async (req) => {
  if (!req) return
  await nextTick()
  const el = textarea.value
  if (!el) return
  resize()
  const shouldFocus = req.focus && !isCoarse.value
  if (shouldFocus) el.focus({ preventScroll: true })
  try {
    el.setSelectionRange(req.start, req.end)
  }
  catch {
    /* ignora */
  }
})

watch(() => review.text.value, () => nextTick(resize), { flush: 'post' })
watch(segments, () => {
  if (review.activeId.value && review.activeSource.value === 'editor') nextTick(positionPopover)
})

function onDocumentPointerDown(event: PointerEvent) {
  if (!review.activeId.value || review.activeSource.value !== 'editor') return
  const target = event.target as Node
  if (popover.value?.el?.contains(target) || textarea.value?.contains(target)) return
  if ((target as HTMLElement).closest?.('.toasts, dialog')) return
  review.focusIssue(null)
}

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  isCoarse.value = window.matchMedia('(pointer: coarse)').matches
  resize()
  resizeObserver = new ResizeObserver(() => {
    resize()
    if (review.activeId.value) positionPopover()
  })
  if (wrapper.value) resizeObserver.observe(wrapper.value)
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})

const showPopover = computed(() => !!review.activeIssue.value && review.activeSource.value === 'editor')

defineExpose({ focus: () => textarea.value?.focus() })

const categoryOrder: IssueCategory[] = ['spelling', 'grammar', 'punctuation', 'style']
const legend = computed(() => categoryOrder.filter(c => review.counts.value[c] > 0))
</script>

<template>
  <div ref="wrapper" class="editor">
    <div ref="backdrop" class="editor__surface editor__backdrop" aria-hidden="true"><Highlights /></div>
    <textarea
      ref="textarea"
      class="editor__surface editor__input"
      :value="review.text.value"
      :maxlength="MAX_CHARS"
      :lang="review.variant.value"
      placeholder="Digite ou cole seu texto aqui…"
      aria-label="Texto para revisão"
      aria-describedby="editor-help"
      spellcheck="false"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="sentences"
      @input="onInput"
      @click="onPointerUp"
      @keydown="onKeydown"
    />
    <p id="editor-help" class="sr-only">
      Os problemas encontrados ficam sublinhados. Posicione o cursor sobre um trecho sublinhado para ver a sugestão.
      Atalhos: Ctrl+Z desfaz, Ctrl+Y refaz, Ctrl+Enter verifica agora, Alt+seta para baixo vai ao próximo problema.
    </p>

    <IssuePopover
      v-if="showPopover && review.activeIssue.value"
      ref="popover"
      :issue="review.activeIssue.value"
      :sheet="isSheet"
      :style="popoverStyle"
      @close="review.focusIssue(null)"
    />

    <span v-if="legend.length" class="sr-only">Legenda: {{ legend.join(', ') }}</span>
  </div>
</template>

<style scoped>
.editor {
  position: relative;
  min-height: inherit;
}

.editor__surface {
  margin: 0;
  border: 0;
  padding: 20px 18px 28px;
  font-family: var(--font);
  font-size: var(--editor-font-size);
  line-height: var(--editor-line-height);
  letter-spacing: normal;
  font-feature-settings: 'cv11', 'ss01';
  white-space: pre-wrap;
  overflow-wrap: break-word;
  word-break: normal;
  tab-size: 4;
  text-rendering: optimizeLegibility;
}

.editor__backdrop {
  position: absolute;
  inset: 0;
  color: transparent;
  pointer-events: none;
  overflow: hidden;
  user-select: none;
}

.editor__input {
  position: relative;
  display: block;
  width: 100%;
  min-height: max(260px, 42dvh);
  resize: none;
  overflow: hidden;
  background: transparent;
  color: var(--text);
  caret-color: var(--primary);
  outline: none;
}

.editor__input::placeholder {
  color: var(--muted);
  opacity: 0.85;
}

.editor :deep(.mark) {
  color: transparent;
  background: color-mix(in srgb, var(--cat) 9%, transparent);
  border-radius: 3px;
  text-decoration-line: underline;
  text-decoration-color: var(--cat);
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
  text-decoration-skip-ink: none;
  transition: background-color 0.15s;
}

.editor :deep(.mark--wide) {
  background: transparent;
  text-decoration-style: dotted;
  text-decoration-thickness: 2px;
}

.editor :deep(.mark--active) {
  background: color-mix(in srgb, var(--cat) 22%, transparent);
}

@media (min-width: 768px) {
  .editor__surface {
    padding: 28px 32px 36px;
  }

  .editor__input {
    min-height: 460px;
  }
}
</style>

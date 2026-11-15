/**
 * Estado e ações da revisão. Criado uma vez na página (`createReview`) e
 * compartilhado com os componentes via provide/inject (`useReview`).
 */
import type { InjectionKey } from 'vue'
import { Checker } from '~/engine/checker'
import type { RemoteState } from '~/engine/checker'
import type { DetectionResult } from '~/engine/detect'
import { detectLanguage } from '~/engine/detect'
import { applyAll as applyAllEdits, applyReplacement, diffTexts, ignoreKey, shiftIssues } from '~/engine/edit'
import type { DictionaryState } from '~/engine/engines/local/LocalEngine'
import { VARIANTS, languageOf } from '~/engine/languages'
import { computeStats } from '~/engine/text/stats'
import type { CheckOptions, Issue, IssueCategory, VariantCode } from '~/engine/types'
import { EngineError } from '~/engine/types'
import { readStorage, removeStorage, writeStorage } from '~/utils/storage'

export const MAX_CHARS = 50_000
const AUTO_CHECK_DELAY = 750

export type FocusSource = 'editor' | 'list'

export interface SelectionRequest {
  start: number
  end: number
  focus: boolean
  nonce: number
}

export const CATEGORIES: IssueCategory[] = ['spelling', 'grammar', 'punctuation', 'style']

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  spelling: 'Ortografia',
  grammar: 'Gramática',
  punctuation: 'Pontuação',
  style: 'Estilo',
}

export function createReview() {
  const { settings, loaded: settingsLoaded, languageToolUrl, isPublicLanguageTool, addPersonalWord, removePersonalWord } = useSettings()
  const toast = useToast()
  const config = useRuntimeConfig()
  const history = useHistory()

  const text = ref('')
  const rawIssues = shallowRef<Issue[]>([])
  const ignored = shallowRef<Set<string>>(new Set())
  const activeId = ref<string | null>(null)
  const activeSource = ref<FocusSource>('editor')
  const filter = ref<IssueCategory | null>(null)
  const running = ref(false)
  const dictionary = ref<DictionaryState>('idle')
  const remote = ref<RemoteState>({ status: 'disabled' })
  const checkedText = ref<string | null>(null)
  const lastError = ref<string | null>(null)
  const baseline = ref<string | null>(null)
  const selectionRequest = ref<SelectionRequest | null>(null)
  const announcement = ref('')
  const ready = ref(false)
  const lastDetection = ref<DetectionResult | null>(null)

  let checker: Checker | null = null
  let controller: AbortController | null = null
  let checkTimer: ReturnType<typeof setTimeout> | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let draftTimer: ReturnType<typeof setTimeout> | undefined
  let nonce = 0

  // ─────────────── Idioma ───────────────
  const detection = computed<DetectionResult | null>(() => {
    if (settings.value.language !== 'auto') return null
    return detectLanguage(text.value)
  })
  watch(detection, (d) => {
    if (d && d.confidence >= 0.25) lastDetection.value = d
  })

  const variant = computed<VariantCode>(() => {
    if (settings.value.language !== 'auto') return settings.value.language
    const d = lastDetection.value
    if (!d) return settings.value.preferredVariants.pt
    return d.variant ?? settings.value.preferredVariants[d.language]
  })
  const variantInfo = computed(() => VARIANTS[variant.value])
  const language = computed(() => languageOf(variant.value))

  const options = computed<CheckOptions>(() => ({
    variant: variant.value,
    register: settings.value.register,
    strict: settings.value.strict,
    personalWords: settings.value.personalWords,
  }))

  // ─────────────── Problemas ───────────────
  const personalSet = computed(() => new Set(settings.value.personalWords.map(w => w.toLocaleLowerCase())))

  const issues = computed(() => rawIssues.value.filter(i =>
    !ignored.value.has(ignoreKey(i))
    && !(i.category === 'spelling' && personalSet.value.has(i.text.toLocaleLowerCase())),
  ))

  const counts = computed(() => {
    const c: Record<IssueCategory, number> = { spelling: 0, grammar: 0, punctuation: 0, style: 0 }
    for (const i of issues.value) c[i.category]++
    return c
  })

  const listIssues = computed(() => (filter.value ? issues.value.filter(i => i.category === filter.value) : issues.value))
  const fixableCount = computed(() => issues.value.filter(i => i.replacements.length > 0).length)
  const activeIssue = computed(() => issues.value.find(i => i.id === activeId.value) ?? null)

  const stats = computed(() => computeStats(text.value, variant.value))
  const isEmpty = computed(() => !text.value.trim())
  const tooLong = computed(() => text.value.length > MAX_CHARS)
  const stale = computed(() => checkedText.value !== text.value)

  // ─────────────── Verificação ───────────────
  function applySnapshot(snapshotText: string, snapIssues: Issue[]) {
    let list = snapIssues
    if (text.value !== snapshotText) {
      const change = diffTexts(snapshotText, text.value)
      if (change) list = shiftIssues(list, change, text.value)
    }
    rawIssues.value = list
    if (activeId.value && !list.some(i => i.id === activeId.value)) activeId.value = null
  }

  async function runCheck() {
    clearTimeout(checkTimer)
    clearTimeout(retryTimer)
    if (!checker) return
    const snapshotText = text.value
    lastError.value = null

    if (!snapshotText.trim()) {
      controller?.abort()
      rawIssues.value = []
      checkedText.value = snapshotText
      running.value = false
      return
    }
    if (snapshotText.length > MAX_CHARS) {
      controller?.abort()
      running.value = false
      lastError.value = `O texto tem ${snapshotText.length.toLocaleString('pt-BR')} caracteres. O limite é ${MAX_CHARS.toLocaleString('pt-BR')}.`
      return
    }

    controller?.abort()
    const current = new AbortController()
    controller = current
    running.value = true

    try {
      const final = await checker.check(
        snapshotText,
        { ...options.value, personalWords: [...settings.value.personalWords] },
        settings.value.engine,
        (snap) => {
          if (current.signal.aborted) return
          applySnapshot(snapshotText, snap.issues)
          dictionary.value = snap.dictionary
          remote.value = snap.remote
        },
        current.signal,
        isPublicLanguageTool.value,
      )
      if (current.signal.aborted) return
      applySnapshot(snapshotText, final.issues)
      dictionary.value = final.dictionary
      remote.value = final.remote
      checkedText.value = snapshotText
      running.value = false

      const total = issues.value.length
      announcement.value = total === 0 ? 'Nenhum problema encontrado.' : `${total} ${total === 1 ? 'problema encontrado' : 'problemas encontrados'}.`

      if (final.remote.status === 'error' && final.remote.code === 'rate-limit') {
        // Tenta o LanguageTool de novo quando o limite liberar.
        const wait = Math.max(5_000, checker.remote.retryIn() + 500)
        retryTimer = setTimeout(() => {
          if (text.value === snapshotText) runCheck()
        }, wait)
      }
    }
    catch (error) {
      if (error instanceof EngineError && error.code === 'aborted') return
      if (current.signal.aborted) return
      console.error(error)
      running.value = false
      lastError.value = 'Não foi possível concluir a verificação. Tente novamente.'
    }
  }

  function scheduleCheck(delay = AUTO_CHECK_DELAY) {
    clearTimeout(checkTimer)
    checkTimer = setTimeout(runCheck, delay)
  }

  watch(text, (value, previous) => {
    // Mantém os destaques alinhados enquanto o usuário digita.
    const change = diffTexts(previous ?? '', value)
    if (change && rawIssues.value.length) {
      rawIssues.value = shiftIssues(rawIssues.value, change, value)
      if (activeId.value && !rawIssues.value.some(i => i.id === activeId.value)) activeId.value = null
    }
    if (!ready.value) return
    if (!value.trim()) {
      rawIssues.value = []
      checkedText.value = value
      running.value = false
      controller?.abort()
      clearTimeout(checkTimer)
    }
    else if (settings.value.autoCheck) {
      scheduleCheck()
    }
    saveDraftSoon()
  })

  const optionsKey = computed(() => JSON.stringify([options.value, settings.value.engine, languageToolUrl.value]))
  watch(optionsKey, () => {
    if (ready.value && !isEmpty.value) scheduleCheck(50)
  })

  // ─────────────── Rascunho ───────────────
  function saveDraftSoon() {
    clearTimeout(draftTimer)
    draftTimer = setTimeout(() => {
      if (settings.value.saveDraft) writeStorage('draft', text.value)
    }, 400)
  }
  watch(() => settings.value.saveDraft, (save) => {
    if (save) writeStorage('draft', text.value)
    else removeStorage('draft')
  })

  // ─────────────── Edição ───────────────
  function requestSelection(start: number, end = start, focus = true) {
    selectionRequest.value = { start, end, focus, nonce: ++nonce }
  }

  /** Chamado pelo editor a cada digitação. */
  function onInput(value: string, selectionStart: number, selectionEnd: number) {
    text.value = value
    history.record({ text: value, selectionStart, selectionEnd }, 'typing')
  }

  function setText(value: string, selection?: { start: number, end: number }, focus = true) {
    const sel = selection ?? { start: value.length, end: value.length }
    text.value = value
    history.record({ text: value, selectionStart: sel.start, selectionEnd: sel.end }, 'action')
    requestSelection(sel.start, sel.end, focus)
  }

  function applySuggestion(issue: Issue, replacement: string) {
    if (text.value.slice(issue.offset, issue.offset + issue.length) !== issue.text) {
      toast.show('O texto mudou desde a análise. Aguarde a nova verificação.', { tone: 'error' })
      return
    }
    baseline.value ??= text.value
    const { text: next } = applyReplacement(text.value, issue, replacement)
    const caret = issue.offset + replacement.length
    activeId.value = null
    setText(next, { start: caret, end: caret }, activeSource.value === 'editor')
  }

  function ignore(issue: Issue) {
    const key = ignoreKey(issue)
    ignored.value = new Set([...ignored.value, key])
    if (activeId.value === issue.id) activeId.value = null
    toast.show('Sugestão ignorada.', {
      action: {
        label: 'Desfazer',
        handler: () => {
          const next = new Set(ignored.value)
          next.delete(key)
          ignored.value = next
        },
      },
    })
  }

  function addToDictionary(issue: Issue) {
    const word = issue.text
    addPersonalWord(word)
    if (activeId.value === issue.id) activeId.value = null
    toast.show(`“${word}” foi adicionada ao seu dicionário.`, {
      tone: 'success',
      action: { label: 'Desfazer', handler: () => removePersonalWord(word) },
    })
  }

  function applyAll() {
    const { text: next, applied } = applyAllEdits(text.value, issues.value)
    if (!applied) {
      toast.show('Não há sugestões automáticas para aplicar.')
      return
    }
    baseline.value ??= text.value
    activeId.value = null
    setText(next, undefined, false)
    toast.show(`${applied} ${applied === 1 ? 'correção aplicada' : 'correções aplicadas'}.`, {
      tone: 'success',
      action: { label: 'Desfazer', handler: undo },
    })
  }

  function previewAll(): string {
    return applyAllEdits(text.value, issues.value).text
  }

  function undo() {
    const entry = history.undo()
    if (!entry) return
    text.value = entry.text
    requestSelection(entry.selectionStart, entry.selectionEnd)
  }

  function redo() {
    const entry = history.redo()
    if (!entry) return
    text.value = entry.text
    requestSelection(entry.selectionStart, entry.selectionEnd)
  }

  function clear() {
    if (isEmpty.value) return
    activeId.value = null
    ignored.value = new Set()
    baseline.value = null
    setText('', { start: 0, end: 0 })
    toast.show('Texto apagado.', { action: { label: 'Desfazer', handler: undo } })
  }

  async function copy(value = text.value) {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      toast.show('Texto copiado para a área de transferência.', { tone: 'success' })
    }
    catch {
      // Fallback para navegadores sem a API de clipboard (ou sem permissão).
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      toast.show(ok ? 'Texto copiado para a área de transferência.' : 'Não foi possível copiar. Selecione o texto e copie manualmente.', { tone: ok ? 'success' : 'error' })
    }
  }

  function restoreOriginal() {
    if (baseline.value === null) return
    const original = baseline.value
    setText(original, undefined, false)
    baseline.value = null
    toast.show('Texto original restaurado.', { action: { label: 'Desfazer', handler: undo } })
  }

  function focusIssue(id: string | null, source: FocusSource = 'editor') {
    activeSource.value = source
    activeId.value = id
  }

  /** Move o foco para o próximo/anterior problema. */
  function stepIssue(direction: 1 | -1) {
    const list = listIssues.value
    if (!list.length) return
    const index = list.findIndex(i => i.id === activeId.value)
    const next = list[(index + direction + list.length) % list.length]!
    focusIssue(next.id, 'list')
  }

  async function loadSuggestions(issue: Issue) {
    if (!issue.pendingSuggestions || !checker) return
    try {
      const suggestions = await checker.suggest(issue.text, variant.value)
      rawIssues.value = rawIssues.value.map(i => (i.id === issue.id ? { ...i, replacements: suggestions, pendingSuggestions: false } : i))
    }
    catch {
      rawIssues.value = rawIssues.value.map(i => (i.id === issue.id ? { ...i, pendingSuggestions: false } : i))
    }
  }

  function setLanguage(value: 'auto' | VariantCode) {
    settings.value.language = value
    if (value !== 'auto') settings.value.preferredVariants[VARIANTS[value].language] = value
  }

  // ─────────────── Ciclo de vida ───────────────
  // Só inicia depois de conhecer as preferências (ex.: modo somente local).
  function init() {
    const base = new URL(`${config.app.baseURL}dictionaries/`, window.location.href).href
    checker = new Checker({ dictionaryBaseUrl: base, getLanguageToolUrl: () => languageToolUrl.value })

    const draft = settings.value.saveDraft ? readStorage<string>('draft', '') : ''
    if (typeof draft === 'string' && draft) text.value = draft.slice(0, MAX_CHARS)
    history.reset({ text: text.value, selectionStart: text.value.length, selectionEnd: text.value.length })
    if (text.value.trim()) lastDetection.value = detectLanguage(text.value)

    ready.value = true
    if (text.value.trim()) runCheck()

    // Recarrega a verificação remota quando a conexão volta.
    window.addEventListener('online', onOnline)
  }

  onMounted(() => {
    if (settingsLoaded.value) init()
    else {
      const stop = watch(settingsLoaded, (v) => {
        if (!v) return
        stop()
        init()
      })
    }
  })

  function onOnline() {
    if (!isEmpty.value && remote.value.status === 'error') runCheck()
  }

  onBeforeUnmount(() => {
    controller?.abort()
    clearTimeout(checkTimer)
    clearTimeout(retryTimer)
    clearTimeout(draftTimer)
    window.removeEventListener('online', onOnline)
    checker?.dispose()
  })

  return {
    // estado
    text: readonly(text),
    issues,
    listIssues,
    counts,
    fixableCount,
    activeId: readonly(activeId),
    activeIssue,
    activeSource: readonly(activeSource),
    filter,
    running: readonly(running),
    dictionary: readonly(dictionary),
    remote: readonly(remote),
    lastError: readonly(lastError),
    stale,
    baseline: readonly(baseline),
    selectionRequest: readonly(selectionRequest),
    announcement: readonly(announcement),
    ready: readonly(ready),
    detection,
    lastDetection: readonly(lastDetection),
    variant,
    variantInfo,
    language,
    stats,
    isEmpty,
    tooLong,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    settings,
    // ações
    onInput,
    setText,
    runCheck,
    applySuggestion,
    ignore,
    addToDictionary,
    applyAll,
    previewAll,
    undo,
    redo,
    clear,
    copy,
    restoreOriginal,
    resetBaseline: () => { baseline.value = null },
    focusIssue,
    stepIssue,
    loadSuggestions,
    setLanguage,
  }
}

export type Review = ReturnType<typeof createReview>

export const ReviewKey: InjectionKey<Review> = Symbol('review')

export function useReview(): Review {
  const review = inject(ReviewKey)
  if (!review) throw new Error('useReview() precisa ser usado dentro da página do revisor.')
  return review
}

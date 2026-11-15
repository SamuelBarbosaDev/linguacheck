export interface HistoryEntry {
  text: string
  selectionStart: number
  selectionEnd: number
}

const MAX_ENTRIES = 300
const COALESCE_MS = 900

/**
 * Pilha de desfazer/refazer. Digitação contínua é agrupada em um único
 * passo; correções aplicadas, colagens e limpezas geram passos próprios.
 */
export function useHistory() {
  const entries = shallowRef<HistoryEntry[]>([])
  const index = ref(-1)
  let lastTyping = 0

  const canUndo = computed(() => index.value > 0)
  const canRedo = computed(() => index.value < entries.value.length - 1)

  function reset(entry: HistoryEntry) {
    entries.value = [entry]
    index.value = 0
    lastTyping = 0
  }

  /** Registra um novo estado. `typing` agrupa com o passo anterior se for recente. */
  function record(entry: HistoryEntry, kind: 'typing' | 'action') {
    const current = entries.value[index.value]
    if (current && current.text === entry.text) return
    const now = Date.now()
    let list = entries.value.slice(0, index.value + 1)
    if (kind === 'typing' && lastTyping && now - lastTyping < COALESCE_MS && list.length > 1) {
      list[list.length - 1] = entry
    }
    else {
      list.push(entry)
    }
    if (list.length > MAX_ENTRIES) list = list.slice(list.length - MAX_ENTRIES)
    entries.value = list
    index.value = list.length - 1
    lastTyping = kind === 'typing' ? now : 0
  }

  function undo(): HistoryEntry | undefined {
    if (!canUndo.value) return undefined
    index.value--
    lastTyping = 0
    return entries.value[index.value]
  }

  function redo(): HistoryEntry | undefined {
    if (!canRedo.value) return undefined
    index.value++
    lastTyping = 0
    return entries.value[index.value]
  }

  return { canUndo, canRedo, reset, record, undo, redo }
}

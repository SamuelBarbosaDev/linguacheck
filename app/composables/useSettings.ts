import type { EngineMode } from '~/engine/checker'
import { DEFAULT_VARIANTS, isVariantCode } from '~/engine/languages'
import type { LanguageCode, Register, VariantCode } from '~/engine/types'
import { readStorage, writeStorage } from '~/utils/storage'

export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  /** 'auto' = detectar o idioma; ou uma variante fixa. */
  language: 'auto' | VariantCode
  /** Variante usada quando o idioma é detectado automaticamente. */
  preferredVariants: Record<LanguageCode, VariantCode>
  engine: EngineMode
  /** Vazio = servidor público do LanguageTool. */
  languageToolUrl: string
  strict: boolean
  register: Register
  autoCheck: boolean
  saveDraft: boolean
  personalWords: string[]
  theme: Theme
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'auto',
  preferredVariants: { ...DEFAULT_VARIANTS },
  engine: 'hybrid',
  languageToolUrl: '',
  strict: false,
  register: 'neutral',
  autoCheck: true,
  saveDraft: true,
  personalWords: [],
  theme: 'system',
}

function sanitize(raw: Partial<Settings>): Settings {
  const s = { ...DEFAULT_SETTINGS, ...raw }
  if (s.language !== 'auto' && !isVariantCode(s.language)) s.language = 'auto'
  s.preferredVariants = { ...DEFAULT_VARIANTS, ...(raw.preferredVariants ?? {}) }
  for (const key of Object.keys(s.preferredVariants) as LanguageCode[]) {
    if (!isVariantCode(s.preferredVariants[key])) s.preferredVariants[key] = DEFAULT_VARIANTS[key]
  }
  if (!['hybrid', 'local'].includes(s.engine)) s.engine = 'hybrid'
  if (!['formal', 'neutral', 'informal'].includes(s.register)) s.register = 'neutral'
  if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = 'system'
  s.personalWords = Array.isArray(s.personalWords) ? s.personalWords.filter(w => typeof w === 'string').slice(0, 5000) : []
  s.languageToolUrl = typeof s.languageToolUrl === 'string' ? s.languageToolUrl.trim() : ''
  return s
}

/** Configurações do usuário, persistidas neste navegador. */
export function useSettings() {
  const settings = useState<Settings>('settings', () => ({ ...DEFAULT_SETTINGS, preferredVariants: { ...DEFAULT_VARIANTS } }))
  const loaded = useState('settings-loaded', () => false)

  /** Lê as preferências salvas (chamado pelo plugin após a hidratação). */
  function load() {
    if (!import.meta.client || loaded.value) return
    settings.value = sanitize(readStorage<Partial<Settings>>('settings', {}))
    loaded.value = true
    watch(settings, value => writeStorage('settings', value), { deep: true })
  }

  const config = useRuntimeConfig()
  const languageToolUrl = computed(() => settings.value.languageToolUrl || config.public.languageToolUrl)
  const isPublicLanguageTool = computed(() => !settings.value.languageToolUrl)

  function addPersonalWord(word: string) {
    const w = word.trim()
    if (!w || settings.value.personalWords.some(p => p.toLocaleLowerCase() === w.toLocaleLowerCase())) return
    settings.value.personalWords = [...settings.value.personalWords, w].sort((a, b) => a.localeCompare(b))
  }

  function removePersonalWord(word: string) {
    settings.value.personalWords = settings.value.personalWords.filter(w => w !== word)
  }

  function reset() {
    settings.value = { ...DEFAULT_SETTINGS, preferredVariants: { ...DEFAULT_VARIANTS }, personalWords: settings.value.personalWords }
  }

  return { settings, loaded: readonly(loaded), load, languageToolUrl, isPublicLanguageTool, addPersonalWord, removePersonalWord, reset }
}

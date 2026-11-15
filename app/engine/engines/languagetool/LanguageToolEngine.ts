/**
 * Integração com a API HTTP do LanguageTool (https://languagetool.org/http-api/).
 *
 * - Usa por padrão o endpoint público e gratuito, que dispensa chave de API
 *   e aceita requisições do navegador (CORS liberado). Nenhuma credencial é
 *   embutida no site.
 * - Limites do plano gratuito: 20 requisições/min, 75 KB/min e 20 KB por
 *   requisição. O cliente respeita esses limites localmente e usa cache.
 * - O endpoint é configurável: pode apontar para um servidor LanguageTool
 *   próprio (ex.: Docker `erikvl87/languagetool`), sem limites.
 */
import { VARIANTS } from '../../languages'
import type { CheckEngine, CheckOptions, Issue, IssueCategory } from '../../types'
import { EngineError } from '../../types'
import { hashString, utf8Length } from '../../text/utils'

export const LT_MAX_BYTES = 20_000
const WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 18
const MAX_BYTES_PER_WINDOW = 70_000
const TIMEOUT_MS = 20_000

interface LTMatch {
  message: string
  shortMessage?: string
  offset: number
  length: number
  replacements: { value: string }[]
  rule: {
    id: string
    subId?: string
    description: string
    issueType?: string
    category: { id: string, name: string }
    urls?: { value: string }[]
  }
}

interface LTResponse {
  matches: LTMatch[]
  language?: { code: string, detectedLanguage?: { code: string, confidence?: number } }
}

const STYLE_CATEGORIES = new Set([
  'STYLE', 'REDUNDANCY', 'COLLOQUIALISMS', 'REPETITIONS', 'REPETITIONS_STYLE', 'PLAIN_ENGLISH', 'WIKIPEDIA',
  'GENDER_NEUTRALITY', 'REGIONALISMS', 'AMERICAN_ENGLISH_STYLE', 'BRITISH_ENGLISH', 'CREATIVE_WRITING',
  'TEXT_ANALYSIS', 'FORMAL_SPEECH', 'SEMANTICS_STYLE', 'CLARITY',
])
const PUNCTUATION_CATEGORIES = new Set(['PUNCTUATION', 'TYPOGRAPHY'])
const SPELLING_CATEGORIES = new Set(['TYPOS', 'CASING', 'SPELLING', 'COMPOUNDING'])

/** Converte a categoria do LanguageTool para as categorias da interface. */
export function mapCategory(match: Pick<LTMatch, 'rule'>): IssueCategory {
  const category = match.rule.category.id
  const issueType = match.rule.issueType
  if (issueType === 'misspelling' || SPELLING_CATEGORIES.has(category)) return 'spelling'
  if (PUNCTUATION_CATEGORIES.has(category) || issueType === 'typographical' || issueType === 'whitespace') return 'punctuation'
  if (STYLE_CATEGORIES.has(category) || issueType === 'style' || issueType === 'register' || issueType === 'locale-violation') return 'style'
  return 'grammar'
}

/** Remove emojis decorativos que algumas regras do LanguageTool trazem no título. */
export function cleanTitle(title: string): string {
  return title.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim().replace(/[.:]$/, '')
}

/** Remove a marcação `<suggestion>` das mensagens do LanguageTool. */
export function cleanMessage(message: string): string {
  return message.replace(/<suggestion>(.*?)<\/suggestion>/g, '“$1”').replace(/\s+/g, ' ').trim()
}

export function mapMatches(text: string, response: LTResponse): Issue[] {
  return response.matches.map(m => ({
    id: `languagetool:${m.rule.id}:${m.offset}:${m.length}`,
    offset: m.offset,
    length: m.length,
    category: mapCategory(m),
    ruleId: m.rule.id,
    title: cleanTitle(m.shortMessage || m.rule.description || m.rule.category.name),
    message: cleanMessage(m.message),
    replacements: m.replacements.slice(0, 6).map(r => r.value),
    source: 'languagetool' as const,
    text: text.slice(m.offset, m.offset + m.length),
    url: m.rule.urls?.[0]?.value,
  }))
}

export class LanguageToolEngine implements CheckEngine {
  readonly id = 'languagetool' as const
  private history: { time: number, bytes: number }[] = []
  private cache = new Map<string, Issue[]>()
  private blockedUntil = 0

  constructor(private getEndpoint: () => string) {}

  /** Indica se é possível enviar uma requisição agora (limites locais). */
  canRequest(bytes: number): boolean {
    const now = Date.now()
    if (now < this.blockedUntil) return false
    this.history = this.history.filter(h => now - h.time < WINDOW_MS)
    const usedBytes = this.history.reduce((acc, h) => acc + h.bytes, 0)
    return this.history.length < MAX_REQUESTS_PER_WINDOW && usedBytes + bytes <= MAX_BYTES_PER_WINDOW
  }

  /** Milissegundos até liberar uma nova requisição. */
  retryIn(): number {
    const now = Date.now()
    if (now < this.blockedUntil) return this.blockedUntil - now
    const oldest = this.history[0]
    return oldest ? Math.max(0, WINDOW_MS - (now - oldest.time)) : 0
  }

  async check(text: string, options: CheckOptions, signal?: AbortSignal): Promise<Issue[]> {
    const endpoint = this.getEndpoint().replace(/\/+$/, '')
    const isPublic = /api\.languagetool(plus)?\.org/.test(endpoint)
    const bytes = utf8Length(text)
    if (isPublic && bytes > LT_MAX_BYTES) {
      throw new EngineError('too-long', 'O texto excede 20 KB, o limite do servidor público do LanguageTool.')
    }

    const key = hashString(`${endpoint}|${options.variant}|${options.strict}|${text}`)
    const cached = this.cache.get(key)
    if (cached) return cached

    if (isPublic && !this.canRequest(bytes)) {
      throw new EngineError('rate-limit', 'Limite de verificações por minuto do LanguageTool atingido.')
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new EngineError('offline', 'Sem conexão com a internet.')
    }

    const body = new URLSearchParams({
      text,
      language: VARIANTS[options.variant].languageTool,
      level: options.strict ? 'picky' : 'default',
    })

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort('timeout'), TIMEOUT_MS)
    const onAbort = () => controller.abort('aborted')
    signal?.addEventListener('abort', onAbort, { once: true })
    this.history.push({ time: Date.now(), bytes })

    let response: Response
    try {
      // Corpo "application/x-www-form-urlencoded": requisição simples, sem preflight CORS.
      response = await fetch(`${endpoint}/check`, {
        method: 'POST',
        body,
        signal: controller.signal,
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
    }
    catch (error) {
      if (controller.signal.aborted) {
        if (controller.signal.reason === 'timeout') throw new EngineError('timeout', 'O LanguageTool demorou demais para responder.')
        throw new EngineError('aborted', 'Verificação cancelada.')
      }
      throw new EngineError('offline', `Não foi possível conectar ao LanguageTool (${(error as Error).message}).`)
    }
    finally {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', onAbort)
    }

    if (response.status === 429) {
      this.blockedUntil = Date.now() + WINDOW_MS
      throw new EngineError('rate-limit', 'O LanguageTool limitou as requisições temporariamente.')
    }
    if (response.status === 413) throw new EngineError('too-long', 'Texto longo demais para o LanguageTool.')
    if (!response.ok) {
      const detail = (await response.text().catch(() => '')).slice(0, 200)
      throw new EngineError('server', `O LanguageTool respondeu com erro ${response.status}. ${detail}`.trim())
    }

    const data = (await response.json()) as LTResponse
    const issues = mapMatches(text, data)
    if (this.cache.size > 100) this.cache.delete(this.cache.keys().next().value!)
    this.cache.set(key, issues)
    return issues
  }
}

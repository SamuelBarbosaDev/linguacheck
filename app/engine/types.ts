/**
 * Tipos centrais do motor de revisão.
 *
 * Nada aqui depende de Vue/Nuxt: o motor pode ser reutilizado em outro
 * front-end, em um worker ou em testes de unidade.
 */

export type LanguageCode = 'pt' | 'en' | 'es'

export type VariantCode = 'pt-BR' | 'pt-PT' | 'en-US' | 'en-GB' | 'es-ES' | 'es-419' | 'es-AR'

/** Categorias exibidas para o usuário. */
export type IssueCategory = 'spelling' | 'grammar' | 'punctuation' | 'style'

export type EngineId = 'languagetool' | 'local'

/** Registro de escrita escolhido pelo usuário — influencia regras de estilo. */
export type Register = 'formal' | 'neutral' | 'informal'

export interface Issue {
  /** Identificador estável dentro de um resultado. */
  id: string
  offset: number
  length: number
  category: IssueCategory
  /** Identificador da regra (ex.: `PT_CRASE_PRONOUN`, `MORFOLOGIK_RULE_EN_US`). */
  ruleId: string
  /** Título curto, no idioma do texto (ex.: "Possível erro ortográfico"). */
  title: string
  /** Explicação do problema, no idioma do texto. */
  message: string
  replacements: string[]
  /** Quando `true`, as sugestões ainda serão calculadas sob demanda. */
  pendingSuggestions?: boolean
  source: EngineId
  /** Trecho do texto coberto pelo problema (no momento da análise). */
  text: string
  /** Link com mais informações sobre a regra, quando houver. */
  url?: string
  /** Regra local que complementa o LanguageTool (mantida no modo híbrido). */
  supplemental?: boolean
}

export interface CheckOptions {
  variant: VariantCode
  register: Register
  /** Modo rigoroso: ativa regras mais exigentes (LanguageTool `level=picky`). */
  strict: boolean
  /** Palavras do dicionário pessoal (nunca marcadas como erro). */
  personalWords: string[]
}

export interface EngineReport {
  engine: EngineId
  ok: boolean
  durationMs: number
  error?: EngineError
}

export type EngineErrorCode =
  | 'offline'
  | 'rate-limit'
  | 'too-long'
  | 'timeout'
  | 'server'
  | 'aborted'
  | 'unavailable'

export class EngineError extends Error {
  constructor(
    public code: EngineErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'EngineError'
  }
}

/** Contrato de qualquer mecanismo de correção (remoto ou local). */
export interface CheckEngine {
  readonly id: EngineId
  check(text: string, options: CheckOptions, signal?: AbortSignal): Promise<Issue[]>
}

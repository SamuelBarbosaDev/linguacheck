import type { CheckOptions, IssueCategory, LanguageCode, Register, VariantCode } from '../types'
import type { Range, Sentence, Token } from '../text/tokenize'

/** Verificador ortográfico disponível para as regras (Hunspell no worker). */
export interface Speller {
  spell(word: string): boolean
  suggest(word: string): string[]
}

export interface RuleContext {
  text: string
  variant: VariantCode
  options: CheckOptions
  sentences: Sentence[]
  tokens: Token[]
  /** Trechos ignorados (URLs, e-mails, menções). */
  skip: Range[]
  /** Disponível apenas quando o dicionário já foi carregado. */
  speller?: Speller
  language: LanguageDefinition
}

export interface RuleMatch {
  offset: number
  length: number
  replacements: string[]
  /** Sobrescreve a mensagem padrão da regra. */
  message?: string
  title?: string
}

export interface Rule {
  id: string
  category: IssueCategory
  /** Título curto, no idioma do texto. */
  title: string
  /** Explicação padrão, no idioma do texto. */
  message: string
  /**
   * Regras "suplementares" continuam ativas mesmo quando o LanguageTool
   * responde, pois cobrem análises que ele não faz (ex.: variante regional,
   * repetição de palavras próximas, frases longas).
   */
  supplemental?: boolean
  /** Restringe a regra a algumas variantes. */
  variants?: VariantCode[]
  /** Restringe a regra a alguns registros de escrita. */
  registers?: Register[]
  /** Só roda no modo rigoroso. */
  strictOnly?: boolean
  url?: string
  check(ctx: RuleContext): RuleMatch[]
}

export interface VariantDefinition {
  code: VariantCode
  language: LanguageCode
  /** Nome no próprio idioma (ex.: "English (UK)"). */
  nativeName: string
  /** Nome exibido na interface (em português). */
  label: string
  /** Rótulo curto (ex.: "BR", "UK"). */
  short: string
  /** Código aceito pela API do LanguageTool. */
  languageTool: string
  /** Arquivo Hunspell em /dictionaries (sem extensão). */
  dictionary: string
}

/** Mensagens das regras comuns, escritas no idioma do texto. */
export interface CommonMessages {
  categoryTitles: Record<IssueCategory, string>
  spelling: { title: string, message: (word: string) => string }
  doubleSpace: string
  spaceBeforePunctuation: string
  missingSpaceAfter: string
  repeatedPunctuation: string
  exaggeratedPunctuation: string
  wordRepetition: (word: string) => string
  sentenceCapital: string
  unbalancedParenthesis: string
  unbalancedQuotes: string
  longSentence: (words: number) => string
  repeatedWordNearby: (word: string) => string
  missingFinalPunctuation: string
  spaceInsideBrackets: string
  dash: string
  /** Título das mensagens (curtos). */
  titles: {
    whitespace: string
    punctuation: string
    repetition: string
    capitalization: string
    brackets: string
    longSentence: string
    style: string
  }
}

export interface ReadabilityResult {
  /** Pontuação 0–100 (quanto maior, mais fácil). */
  score: number
  /** Nome da fórmula utilizada. */
  formula: string
}

export interface LanguageDefinition {
  code: LanguageCode
  /** Nome no próprio idioma. */
  nativeName: string
  /** Nome na interface (português). */
  label: string
  variants: VariantDefinition[]
  /** Abreviações que não encerram frases (minúsculas, sem o ponto final). */
  abbreviations: ReadonlySet<string>
  /** Palavras funcionais — usadas na detecção de idioma e nas regras de repetição. */
  stopwords: ReadonlySet<string>
  /** Repetições legítimas ("had had", "que que" etc.). */
  allowedRepetitions: ReadonlySet<string>
  /** Limite de palavras para considerar uma frase longa. */
  longSentenceWords: number
  messages: CommonMessages
  rules: Rule[]
  syllables(word: string): number
  readability(stats: { words: number, sentences: number, syllables: number }): ReadabilityResult
}

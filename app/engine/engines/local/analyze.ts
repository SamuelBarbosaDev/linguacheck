/**
 * Análise local: ortografia (Hunspell) + regras gramaticais, de pontuação e
 * de estilo do idioma. Função pura — roda tanto no Web Worker quanto em
 * testes de unidade (Node).
 */
import { languageOf } from '../../languages'
import type { Rule, RuleContext, Speller } from '../../rules/types'
import { findSkipRanges, splitSentences, tokenize } from '../../text/tokenize'
import type { Token } from '../../text/tokenize'
import { isCapitalized, isUpperCase, normalizeApostrophes } from '../../text/utils'
import type { CheckOptions, Issue } from '../../types'

export interface AnalyzeOptions {
  speller?: Speller
  /** Tempo máximo (ms) gasto calculando sugestões ortográficas. */
  suggestionBudgetMs?: number
  /** Cache de sugestões compartilhado entre análises. */
  suggestionCache?: Map<string, string[]>
}

export function isRuleActive(rule: Rule, options: CheckOptions): boolean {
  if (rule.variants && !rule.variants.includes(options.variant)) return false
  if (rule.registers && !rule.registers.includes(options.register)) return false
  if (rule.strictOnly && !options.strict) return false
  return true
}

export function analyze(text: string, options: CheckOptions, extra: AnalyzeOptions = {}): Issue[] {
  const language = languageOf(options.variant)
  const skip = findSkipRanges(text)
  const sentences = splitSentences(text, language.abbreviations)
  const tokens = tokenize(text, sentences, skip)
  const ctx: RuleContext = { text, variant: options.variant, options, sentences, tokens, skip, speller: extra.speller, language }

  const issues: Issue[] = []

  for (const rule of language.rules) {
    if (!isRuleActive(rule, options)) continue
    let matches
    try {
      matches = rule.check(ctx)
    }
    catch (error) {
      console.error(`[linguacheck] regra ${rule.id} falhou`, error)
      continue
    }
    for (const m of matches) {
      issues.push({
        id: `local:${rule.id}:${m.offset}:${m.length}`,
        offset: m.offset,
        length: m.length,
        category: rule.category,
        ruleId: rule.id,
        title: m.title ?? rule.title,
        message: m.message ?? rule.message,
        replacements: m.replacements,
        source: 'local',
        text: text.slice(m.offset, m.offset + m.length),
        url: rule.url,
        supplemental: rule.supplemental || undefined,
      })
    }
  }

  if (extra.speller) {
    issues.push(...spellingIssues(text, tokens, ctx, options, extra))
  }

  return dedupe(issues).sort((a, b) => a.offset - b.offset || b.length - a.length)
}

function spellingIssues(text: string, tokens: Token[], ctx: RuleContext, options: CheckOptions, extra: AnalyzeOptions): Issue[] {
  const speller = extra.speller!
  const personal = new Set(options.personalWords.map(w => w.toLocaleLowerCase()))
  const cache = extra.suggestionCache ?? new Map<string, string[]>()
  const budget = extra.suggestionBudgetMs ?? 300
  const started = Date.now()
  const msg = ctx.language.messages.spelling
  const sentenceStarts = new Set(ctx.sentences.map(s => s.offset))
  const out: Issue[] = []

  for (const token of tokens) {
    const raw = token.value
    if (raw.length < 2 || /\p{N}/u.test(raw)) continue
    const word = normalizeApostrophes(raw)
    if (personal.has(word.toLocaleLowerCase())) continue
    // Siglas ("ONU", "HTML") e palavras com maiúsculas internas ("iPhone", "McDonald").
    if (isUpperCase(word) && word.length <= 6) continue
    if (/\p{Ll}\p{Lu}/u.test(word)) continue

    if (isCorrect(word, speller)) continue

    const atSentenceStart = isSentenceStart(text, token.offset, sentenceStarts)
    if (isCapitalized(word)) {
      // Provável nome próprio no meio da frase.
      if (!atSentenceStart) continue
      if (isCorrect(word.toLocaleLowerCase(), speller)) continue
    }

    const key = `${options.variant}:${word}`
    let replacements = cache.get(key)
    let pending = false
    if (!replacements) {
      if (Date.now() - started < budget) {
        replacements = speller.suggest(word).slice(0, 5)
        cache.set(key, replacements)
      }
      else {
        replacements = []
        pending = true
      }
    }

    out.push({
      id: `local:SPELLING:${token.offset}:${raw.length}`,
      offset: token.offset,
      length: raw.length,
      category: 'spelling',
      ruleId: `HUNSPELL_${options.variant.replace('-', '_').toUpperCase()}`,
      title: msg.title,
      message: msg.message(raw),
      replacements: raw !== word ? replacements.map(r => r.replace(/'/g, '’')) : replacements,
      pendingSuggestions: pending || undefined,
      source: 'local',
      text: raw,
    })
  }
  return out
}

function isCorrect(word: string, speller: Speller): boolean {
  if (speller.spell(word)) return true
  // Compostos com hífen: aceita se todas as partes existem ("well-known", "bem-vindo").
  if (word.includes('-')) {
    const parts = word.split('-').filter(Boolean)
    if (parts.length > 1 && parts.every(p => speller.spell(p) || /^(?:se|me|te|lhe|lhes|o|a|os|as|lo|la|los|las|nos|vos)$/i.test(p))) return true
  }
  // Elisões: "d'água", "l'eau" — e possessivos ingleses ("John's").
  if (/'s$/i.test(word) && speller.spell(word.slice(0, -2))) return true
  return false
}

function isSentenceStart(text: string, offset: number, starts: Set<number>): boolean {
  if (starts.has(offset)) return true
  // Considera aspas/parênteses/¿¡ antes da palavra.
  let i = offset - 1
  while (i >= 0 && /["“«'(¿¡\[]/.test(text[i]!)) i--
  return starts.has(i + 1)
}

/** Remove duplicatas: quando uma regra e o dicionário marcam o mesmo trecho, fica a regra. */
function dedupe(issues: Issue[]): Issue[] {
  const bySpan = new Map<string, Issue>()
  for (const issue of issues) {
    const key = `${issue.offset}:${issue.length}`
    const existing = bySpan.get(key)
    if (!existing) {
      bySpan.set(key, issue)
      continue
    }
    const isSpelling = (i: Issue) => i.ruleId.startsWith('HUNSPELL')
    if (isSpelling(existing) && !isSpelling(issue)) bySpan.set(key, issue)
  }
  return [...bySpan.values()]
}

import type { IssueCategory, Register, VariantCode } from '../types'
import { inRanges } from '../text/tokenize'
import { alternation, matchCase, uRegex, wordRegex } from '../text/utils'
import type { Rule, RuleContext, RuleMatch } from './types'

interface BaseRuleOptions {
  id: string
  category: IssueCategory
  title: string
  message: string
  supplemental?: boolean
  variants?: VariantCode[]
  registers?: Register[]
  strictOnly?: boolean
  url?: string
}

export interface PatternRuleOptions extends BaseRuleOptions {
  /** Padrão (string recebe fronteiras de palavra Unicode e flags `giu`). */
  pattern: string | RegExp
  /**
   * Gera as sugestões. Retorne `null` para descartar a ocorrência
   * (útil para exceções que a RegExp não consegue expressar).
   */
  replace: (match: RegExpExecArray, ctx: RuleContext) => string | string[] | null
  /** Grupo de captura que delimita o erro (padrão: ocorrência inteira). */
  target?: number
  /** Mensagem específica por ocorrência. */
  messageFor?: (match: RegExpExecArray, ctx: RuleContext) => string | undefined
  /** Preserva maiúsculas/minúsculas do original nas sugestões (padrão: true). */
  keepCase?: boolean
}

function toRegex(pattern: string | RegExp): RegExp {
  if (typeof pattern === 'string') return wordRegex(pattern, 'giud')
  const flags = new Set(pattern.flags.split(''))
  flags.add('g')
  flags.add('d')
  flags.add('u')
  return uRegex(pattern.source, [...flags].join(''))
}

/** Regra baseada em expressão regular. */
export function patternRule(opts: PatternRuleOptions): Rule {
  const regex = toRegex(opts.pattern)
  const { pattern: _p, replace, target, messageFor, keepCase = true, ...meta } = opts
  return {
    ...meta,
    check(ctx) {
      const out: RuleMatch[] = []
      regex.lastIndex = 0
      let m: RegExpExecArray | null
      while ((m = regex.exec(ctx.text))) {
        if (m[0].length === 0) {
          regex.lastIndex++
          continue
        }
        if (inRanges(m.index, ctx.skip)) continue
        const result = replace(m, ctx)
        if (result === null) continue
        const span = target !== undefined && m.indices?.[target] ? m.indices[target]! : [m.index, m.index + m[0].length] as [number, number]
        const original = ctx.text.slice(span[0], span[1])
        const list = (Array.isArray(result) ? result : [result])
          .map(r => (keepCase ? matchCase(original, r) : r))
          .filter((r, i, arr) => r !== original && arr.indexOf(r) === i)
        out.push({
          offset: span[0],
          length: span[1] - span[0],
          replacements: list,
          message: messageFor?.(m, ctx),
        })
      }
      return out
    },
  }
}

export interface PhraseRuleOptions extends BaseRuleOptions {
  /** Expressão incorreta -> sugestão(ões). Chaves em minúsculas. */
  phrases: Record<string, string | string[]>
  /** Mensagem por ocorrência; recebe o trecho encontrado e a primeira sugestão. */
  messageFor?: (found: string, suggestion: string) => string
}

const normalizeKey = (value: string) => value.toLocaleLowerCase().replace(/\s+/g, ' ')

/** Regra baseada em uma lista de expressões (redundâncias, regionalismos, informalidades…). */
export function phraseRule(opts: PhraseRuleOptions): Rule {
  const { phrases, messageFor, ...meta } = opts
  const lookup = new Map(Object.entries(phrases).map(([k, v]) => [normalizeKey(k), v]))
  return patternRule({
    ...meta,
    pattern: alternation(Object.keys(phrases)),
    replace: m => lookup.get(normalizeKey(m[0])) ?? null,
    messageFor: messageFor
      ? (m) => {
          const s = lookup.get(normalizeKey(m[0]))
          return messageFor(m[0], Array.isArray(s) ? s[0]! : s ?? '')
        }
      : undefined,
  })
}

/** Regra programática genérica. */
export function customRule(opts: BaseRuleOptions & { check: Rule['check'] }): Rule {
  return opts
}

/**
 * Tabela de conjugação usada nas regras de concordância sujeito–verbo.
 * Cada linha: formas para [1sg, 2sg, 3sg, 1pl, 2pl, 3pl].
 */
export type Paradigm = readonly [string, string, string, string, string, string]

export interface AgreementOptions extends BaseRuleOptions {
  /** Pronome -> pessoa gramatical (0..5). Pode haver mais de um pronome por pessoa. */
  pronouns: Record<string, number | number[]>
  paradigms: readonly Paradigm[]
  /** Palavras que, logo após o verbo, anulam a regra (ex.: "é que"). */
  exceptionsAfter?: readonly string[]
  /** Palavras que, antes do pronome, anulam a regra (ex.: "if he were"). */
  exceptionsBefore?: readonly string[]
  messageFor: (pronoun: string, found: string, expected: string) => string
}

/**
 * Concordância sujeito–verbo para verbos frequentes: detecta
 * "pronome + forma verbal de outra pessoa" e sugere a forma correta.
 */
export function agreementRule(opts: AgreementOptions): Rule {
  const { pronouns, paradigms, exceptionsAfter = [], exceptionsBefore = [], messageFor, ...meta } = opts
  const formIndex = new Map<string, { paradigm: Paradigm, persons: number[] }[]>()
  for (const p of paradigms) {
    p.forEach((form, person) => {
      for (const f of form.split('|')) {
        const list = formIndex.get(f) ?? []
        const existing = list.find(e => e.paradigm === p)
        if (existing) existing.persons.push(person)
        else list.push({ paradigm: p, persons: [person] })
        formIndex.set(f, list)
      }
    })
  }
  const pronounList = Object.keys(pronouns)
  const forms = [...formIndex.keys()]
  const regex = wordRegex(`(${alternation(pronounList)})\\s+(${alternation(forms)})`, 'giud')
  const after = new Set(exceptionsAfter)
  const before = new Set(exceptionsBefore)

  return {
    ...meta,
    check(ctx) {
      const out: RuleMatch[] = []
      regex.lastIndex = 0
      let m: RegExpExecArray | null
      while ((m = regex.exec(ctx.text))) {
        if (inRanges(m.index, ctx.skip)) continue
        const pronoun = m[1]!.toLocaleLowerCase().replace(/\s+/g, ' ')
        const verb = m[2]!
        const verbLower = verb.toLocaleLowerCase()
        const personsRaw = pronouns[pronoun]
        const persons = Array.isArray(personsRaw) ? personsRaw : [personsRaw!]
        const candidates = formIndex.get(verbLower)
        if (!candidates) continue
        // Se alguma conjugação já concorda com o pronome, está correto.
        if (candidates.some(c => c.persons.some(p => persons.includes(p)))) continue

        const nextWord = ctx.text.slice(m.index + m[0].length).match(/^\s+([\p{L}]+)/u)?.[1]?.toLocaleLowerCase()
        if (nextWord && after.has(nextWord)) continue
        const prevWord = ctx.text.slice(0, m.index).match(/([\p{L}]+)\s*$/u)?.[1]?.toLocaleLowerCase()
        if (prevWord && before.has(prevWord)) continue

        const expected = [...new Set(candidates.flatMap(c => persons.map(p => c.paradigm[p]!.split('|')[0]!)))]
          .filter(e => e && e !== '\u0000')
        const verbStart = m.indices![2]![0]
        out.push({
          offset: verbStart,
          length: verb.length,
          replacements: expected.map(e => matchCase(verb, e)),
          message: messageFor(m[1]!, verb, expected[0] ?? ''),
        })
      }
      return out
    },
  }
}

/** Palavra anterior a uma posição (minúscula). */
export function previousWord(text: string, offset: number): string | undefined {
  return text.slice(Math.max(0, offset - 40), offset).match(/([\p{L}\p{M}'-]+)[^\p{L}\p{M}]*$/u)?.[1]?.toLocaleLowerCase()
}

/** Próxima palavra após uma posição (minúscula). */
export function nextWord(text: string, offset: number): string | undefined {
  return text.slice(offset, offset + 40).match(/^[^\p{L}\p{M}]*([\p{L}\p{M}'-]+)/u)?.[1]?.toLocaleLowerCase()
}

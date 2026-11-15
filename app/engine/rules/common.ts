/**
 * Regras independentes de idioma (mas com mensagens no idioma do texto).
 * Cada idioma instancia estas regras com suas próprias mensagens e exceções.
 */
import type { IssueCategory } from '../types'
import { inRanges } from '../text/tokenize'
import { alternation, capitalize, matchCase, wordRegex } from '../text/utils'
import { customRule, patternRule } from './helpers'
import type { CommonMessages, Rule, RuleContext, RuleMatch } from './types'

export interface CommonRuleConfig {
  prefix: string
  messages: CommonMessages
  /** Substituição sugerida para " - " usado como travessão. */
  dashReplacement: string
  /** Pares de aspas tipográficas usados no idioma. */
  quotePairs: [string, string][]
}

export function createCommonRules(cfg: CommonRuleConfig): Rule[] {
  const { prefix: P, messages: M } = cfg

  return [
    // Dois ou mais espaços entre palavras.
    patternRule({
      id: `${P}_DOUBLE_SPACE`,
      category: 'punctuation',
      title: M.titles.whitespace,
      message: M.doubleSpace,
      pattern: /(?<=\S) {2,}(?=\S)/g,
      replace: () => ' ',
    }),

    // Espaço antes de vírgula, ponto, ponto e vírgula, dois-pontos etc.
    patternRule({
      id: `${P}_SPACE_BEFORE_PUNCT`,
      category: 'punctuation',
      title: M.titles.punctuation,
      message: M.spaceBeforePunctuation,
      pattern: /(?<=[\p{L}\p{N}"”'’)\]])[ \t]+([,;:!?]|\.(?!\.))(?![)(DPp/]|\d)/gu,
      replace: m => m[1]!,
      keepCase: false,
    }),

    // Falta de espaço após vírgula, ponto e vírgula ou fim de frase.
    patternRule({
      id: `${P}_MISSING_SPACE_AFTER`,
      category: 'punctuation',
      title: M.titles.punctuation,
      message: M.missingSpaceAfter,
      pattern: /(?<=[\p{L}\p{M}]{2})([,;]|[.!?](?=\p{Lu}\p{Ll}))(?=[\p{L}])/gu,
      replace: (m, ctx) => {
        // Ignora domínios/arquivos sem protocolo: "site.Com" é raro, mas "Node.js" não.
        const after = ctx.text.slice(m.index + 1).match(/^[\p{L}]+/u)?.[0] ?? ''
        if (m[1] === '.' && /^(js|ts|net|com|org|io|br|pt|es)$/i.test(after)) return null
        return `${m[1]} `
      },
      keepCase: false,
    }),

    // ",," ";;" ".." (exceto reticências).
    patternRule({
      id: `${P}_REPEATED_PUNCT`,
      category: 'punctuation',
      title: M.titles.punctuation,
      message: M.repeatedPunctuation,
      pattern: /,{2,}|;{2,}|:{2,}|(?<!\.)\.\.(?!\.)/g,
      replace: m => (m[0].startsWith('.') ? ['.', '...'] : m[0][0]!),
      keepCase: false,
    }),

    // "!!!", "???", "?!?!" — aceitável apenas em registro informal.
    patternRule({
      id: `${P}_EXAGGERATED_PUNCT`,
      category: 'style',
      title: M.titles.punctuation,
      message: M.exaggeratedPunctuation,
      registers: ['formal', 'neutral'],
      supplemental: true,
      pattern: /[!?]{2,}/g,
      replace: m => (m[0].includes('?') ? '?' : '!'),
      keepCase: false,
    }),

    // Espaço logo após "(" ou antes de ")".
    patternRule({
      id: `${P}_SPACE_INSIDE_BRACKETS`,
      category: 'punctuation',
      title: M.titles.brackets,
      message: M.spaceInsideBrackets,
      pattern: /([([])[ \t]+(?=\S)|(?<=\S)[ \t]+([)\]])/g,
      replace: m => (m[1] ?? m[2])!,
      keepCase: false,
    }),

    // " - " usado como travessão.
    patternRule({
      id: `${P}_DASH`,
      category: 'punctuation',
      title: M.titles.punctuation,
      message: M.dash,
      strictOnly: true,
      supplemental: true,
      pattern: /(?<=[\p{L}\p{N},]) - (?=[\p{L}\p{N}])/gu,
      replace: () => cfg.dashReplacement,
      keepCase: false,
    }),

    wordRepetitionRule(P, M),
    sentenceCapitalRule(P, M),
    bracketBalanceRule(P, M, cfg.quotePairs),
    longSentenceRule(P, M),
    repeatedWordNearbyRule(P, M),
    missingFinalPunctuationRule(P, M),
  ]
}

/** "o o", "the the", "de de". */
function wordRepetitionRule(P: string, M: CommonMessages): Rule {
  const regex = /(?<![\p{L}\p{M}])([\p{L}\p{M}]+)([ \t]+)\1(?![\p{L}\p{M}])/giu
  return customRule({
    id: `${P}_WORD_REPETITION`,
    category: 'grammar',
    title: M.titles.repetition,
    message: M.wordRepetition(''),
    check(ctx) {
      const out: RuleMatch[] = []
      for (const m of ctx.text.matchAll(regex)) {
        const word = m[1]!
        if (inRanges(m.index!, ctx.skip)) continue
        if (ctx.language.allowedRepetitions.has(word.toLocaleLowerCase())) continue
        if (/^\p{N}+$/u.test(word)) continue
        // Destaca a segunda ocorrência (com o espaço anterior) e sugere removê-la.
        const offset = m.index! + word.length
        out.push({
          offset,
          length: m[2]!.length + word.length,
          replacements: [''],
          message: M.wordRepetition(word),
        })
      }
      return out
    },
  })
}

/** Frase iniciada com letra minúscula. */
function sentenceCapitalRule(P: string, M: CommonMessages): Rule {
  return customRule({
    id: `${P}_SENTENCE_CAPITAL`,
    category: 'spelling',
    title: M.titles.capitalization,
    message: M.sentenceCapital,
    check(ctx) {
      const out: RuleMatch[] = []
      ctx.sentences.forEach((s, i) => {
        const prev = ctx.sentences[i - 1]
        // Início do texto ou frase precedida por pontuação final.
        if (prev && !/[.!?…]["”’»)]*$/.test(prev.text)) return
        // Ignora "..." no início (continuação) e reticências na frase anterior.
        if (prev && /(\.\.\.|…)["”’»)]*$/.test(prev.text)) return
        const first = s.text.match(/^[¿¡"“«'(\[]*([\p{L}][\p{L}\p{M}'’-]*)/u)
        if (!first) return
        const word = first[1]!
        const offset = s.offset + first[0].length - word.length
        if (inRanges(offset, ctx.skip)) return
        if (word.charAt(0) === word.charAt(0).toLocaleUpperCase()) return
        // "iPhone", "eBay", "pH"
        if (/\p{Lu}/u.test(word.slice(1))) return
        // Muito curta para ser frase (ex.: item de lista "a)").
        if (s.words < 2 && !prev) return
        out.push({ offset, length: word.length, replacements: [capitalize(word)] })
      })
      return out
    },
  })
}

/** Parênteses, colchetes e aspas sem par (por parágrafo). */
function bracketBalanceRule(P: string, M: CommonMessages, quotePairs: [string, string][]): Rule {
  const pairs: Record<string, string> = { ')': '(', ']': '[' }
  for (const [open, close] of quotePairs) pairs[close] = open
  const opens = new Set(Object.values(pairs))
  return customRule({
    id: `${P}_UNBALANCED`,
    category: 'punctuation',
    title: M.titles.brackets,
    message: M.unbalancedParenthesis,
    check(ctx) {
      const out: RuleMatch[] = []
      let offset = 0
      for (const para of ctx.text.split('\n')) {
        const stack: { char: string, index: number }[] = []
        const straightQuotes: number[] = []
        for (let i = 0; i < para.length; i++) {
          const ch = para[i]!
          const abs = offset + i
          if (inRanges(abs, ctx.skip)) continue
          if (ch === '"') {
            straightQuotes.push(abs)
            continue
          }
          // Itens de lista: "1)", "a)", "b)" no começo da linha.
          if (ch === ')' && /^\s*[\p{L}\p{N}]{1,2}$/u.test(para.slice(0, i))) continue
          // Emoticons ":)" ";)" ":(".
          if ((ch === ')' || ch === '(') && /[:;=]-?$/.test(para.slice(0, i))) continue
          const isOpen = opens.has(ch)
          const expectedOpen = pairs[ch]
          // “ ” e « » podem ser simétricos em algumas fontes: trate fechamento primeiro.
          if (expectedOpen !== undefined) {
            const top = stack[stack.length - 1]
            if (top && top.char === expectedOpen) {
              stack.pop()
              continue
            }
            if (!isOpen) {
              out.push({ offset: abs, length: 1, replacements: [], message: quotePairs.some(q => q[1] === ch) ? M.unbalancedQuotes : M.unbalancedParenthesis })
              continue
            }
          }
          if (isOpen) stack.push({ char: ch, index: abs })
        }
        for (const s of stack) {
          out.push({ offset: s.index, length: 1, replacements: [], message: s.char === '(' || s.char === '[' ? M.unbalancedParenthesis : M.unbalancedQuotes })
        }
        if (straightQuotes.length % 2 === 1) {
          out.push({ offset: straightQuotes[straightQuotes.length - 1]!, length: 1, replacements: [], message: M.unbalancedQuotes })
        }
        offset += para.length + 1
      }
      return out
    },
  })
}

/** Frases longas demais prejudicam a leitura. */
function longSentenceRule(P: string, M: CommonMessages): Rule {
  return customRule({
    id: `${P}_LONG_SENTENCE`,
    category: 'style',
    title: M.titles.longSentence,
    message: M.longSentence(0),
    supplemental: true,
    check(ctx) {
      const limit = ctx.options.strict
        ? Math.round(ctx.language.longSentenceWords * 0.75)
        : ctx.language.longSentenceWords
      return ctx.sentences
        .filter(s => s.words > limit)
        .map(s => ({ offset: s.offset, length: s.text.length, replacements: [], message: M.longSentence(s.words) }))
    },
  })
}

/** Mesma palavra de conteúdo repetida em sequência curta. */
function repeatedWordNearbyRule(P: string, M: CommonMessages): Rule {
  return customRule({
    id: `${P}_REPEATED_WORD_NEARBY`,
    category: 'style',
    title: M.titles.repetition,
    message: M.repeatedWordNearby(''),
    supplemental: true,
    check(ctx) {
      const out: RuleMatch[] = []
      const window = ctx.options.strict ? 25 : 14
      const seen = new Map<string, number>()
      const minLength = 4
      ctx.tokens.forEach((t, i) => {
        const w = t.value.toLocaleLowerCase()
        if (w.length < minLength || /\p{N}/u.test(w) || ctx.language.stopwords.has(w)) return
        const last = seen.get(w)
        if (last !== undefined && i - last <= window && i - last > 1) {
          const prev = ctx.tokens[last]!
          // Só dentro do mesmo parágrafo.
          if (ctx.sentences[prev.sentence]?.paragraph === ctx.sentences[t.sentence]?.paragraph) {
            out.push({ offset: t.offset, length: t.value.length, replacements: [], message: M.repeatedWordNearby(t.value) })
          }
        }
        seen.set(w, i)
      })
      return out
    },
  })
}

/** Parágrafo com várias frases cuja última não termina em pontuação. */
function missingFinalPunctuationRule(P: string, M: CommonMessages): Rule {
  return customRule({
    id: `${P}_MISSING_FINAL_PUNCT`,
    category: 'punctuation',
    title: M.titles.punctuation,
    message: M.missingFinalPunctuation,
    check(ctx) {
      const out: RuleMatch[] = []
      const byParagraph = new Map<number, typeof ctx.sentences>()
      for (const s of ctx.sentences) {
        const list = byParagraph.get(s.paragraph) ?? []
        list.push(s)
        byParagraph.set(s.paragraph, list)
      }
      for (const list of byParagraph.values()) {
        const last = list[list.length - 1]!
        if (list.length < 2 || last.words < 3) continue
        if (/[.!?…:;"”’»)\]]$/.test(last.text)) continue
        const word = last.text.match(/([\p{L}\p{M}\p{N}'’-]+)$/u)?.[1]
        if (!word) continue
        const offset = last.end - word.length
        out.push({ offset, length: word.length, replacements: [`${word}.`] })
      }
      return out
    },
  })
}

export interface PluralAgreementOptions {
  id: string
  title: string
  category?: IssueCategory
  /** Determinantes no plural (os, as, los, las, unos…). */
  pluralDeterminers: readonly string[]
  /** Determinantes no singular cujo substantivo seguinte não deveria estar no plural. */
  singularDeterminers?: readonly string[]
  /** Palavras que podem seguir um determinante plural sem flexão. */
  exceptions: ReadonlySet<string>
  /** Gera formas plurais candidatas. */
  pluralize(word: string): string[]
  /** Gera formas singulares candidatas. */
  singularize(word: string): string[]
  messagePlural: (det: string, word: string, suggestion: string) => string
  messageSingular: (det: string, word: string, suggestion: string) => string
  /** Filtro adicional de contexto (ex.: aceitar "os" só após preposição). */
  accept?: (ctx: RuleContext, offset: number) => boolean
}

/**
 * Concordância nominal simples: "os menino" -> "os meninos".
 * Só sinaliza quando o verificador ortográfico confirma que a forma
 * sugerida existe — isso evita falsos positivos.
 */
export function pluralAgreementRule(opts: PluralAgreementOptions): Rule {
  const plural = wordRegex(`(${alternation(opts.pluralDeterminers)})\\s+([\\p{L}\\p{M}]{3,})`, 'giud')
  const singular = opts.singularDeterminers?.length
    ? wordRegex(`(${alternation(opts.singularDeterminers)})\\s+([\\p{L}\\p{M}]{3,})`, 'giud')
    : null

  const scan = (ctx: RuleContext, regex: RegExp, isPlural: boolean, out: RuleMatch[]) => {
    const speller = ctx.speller!
    regex.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = regex.exec(ctx.text))) {
      const det = m[1]!
      const word = m[2]!
      const lower = word.toLocaleLowerCase()
      if (inRanges(m.index, ctx.skip)) continue
      if (opts.accept && !opts.accept(ctx, m.index)) continue
      if (opts.exceptions.has(lower) || ctx.language.stopwords.has(lower)) continue
      // Nomes próprios: "os Silva".
      if (word.charAt(0) !== lower.charAt(0)) continue
      if (isPlural ? /[sz]$/i.test(lower) || /x$/i.test(lower) : !/s$/i.test(lower)) continue
      if (!speller.spell(word)) continue // erro ortográfico tem prioridade
      const candidates = (isPlural ? opts.pluralize(lower) : opts.singularize(lower))
        .filter(c => c !== lower && speller.spell(c))
      if (!candidates.length) continue
      const start = m.indices![2]![0]
      const replacements = candidates.map(c => matchCase(word, c))
      out.push({
        offset: start,
        length: word.length,
        replacements,
        message: isPlural
          ? opts.messagePlural(det, word, replacements[0]!)
          : opts.messageSingular(det, word, replacements[0]!),
      })
      regex.lastIndex = start // permite sobreposição com o próximo determinante
    }
  }

  return customRule({
    id: opts.id,
    category: opts.category ?? 'grammar',
    title: opts.title,
    message: '',
    check(ctx) {
      if (!ctx.speller) return []
      const out: RuleMatch[] = []
      scan(ctx, plural, true, out)
      if (singular) scan(ctx, singular, false, out)
      return out
    },
  })
}

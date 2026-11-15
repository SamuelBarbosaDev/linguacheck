/**
 * Tokenização e segmentação de frases sensível a abreviações.
 */

export interface Token {
  value: string
  offset: number
  /** Índice da frase à qual o token pertence. */
  sentence: number
}

export interface Sentence {
  offset: number
  /** Posição final (exclusiva). */
  end: number
  text: string
  /** Número de palavras. */
  words: number
  /** Índice do parágrafo. */
  paragraph: number
}

const WORD_RE = /[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*|\p{N}+(?:[.,:]\p{N}+)*/gu

/** Trechos que nunca devem ser analisados como palavras (URLs, e-mails, @menções, #hashtags). */
const SKIP_RE = /\b(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|[@#][\p{L}\p{N}_]+/giu

export interface Range { offset: number, end: number }

/** Intervalos de URLs, e-mails etc. */
export function findSkipRanges(text: string): Range[] {
  const ranges: Range[] = []
  for (const m of text.matchAll(SKIP_RE)) ranges.push({ offset: m.index!, end: m.index! + m[0].length })
  return ranges
}

export function inRanges(offset: number, ranges: Range[]): boolean {
  return ranges.some(r => offset >= r.offset && offset < r.end)
}

export function tokenizeWords(text: string, skip: Range[] = findSkipRanges(text)): Omit<Token, 'sentence'>[] {
  const tokens: Omit<Token, 'sentence'>[] = []
  for (const m of text.matchAll(WORD_RE)) {
    if (inRanges(m.index!, skip)) continue
    tokens.push({ value: m[0], offset: m.index! })
  }
  return tokens
}

/**
 * Divide o texto em frases. Considera parágrafos (quebras de linha) e evita
 * cortar após abreviações conhecidas, iniciais e números decimais.
 */
export function splitSentences(text: string, abbreviations: ReadonlySet<string>): Sentence[] {
  const sentences: Sentence[] = []
  let paragraph = 0
  let start = 0

  const push = (end: number) => {
    const raw = text.slice(start, end)
    const lead = raw.length - raw.trimStart().length
    const trimmed = raw.trim()
    if (trimmed) {
      const offset = start + lead
      sentences.push({
        offset,
        end: offset + trimmed.length,
        text: trimmed,
        words: (trimmed.match(WORD_RE) || []).length,
        paragraph,
      })
    }
    start = end
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (ch === '\n') {
      push(i)
      // Linha em branco = novo parágrafo; quebra simples também separa blocos (listas, títulos).
      paragraph++
      start = i + 1
      continue
    }
    if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '…') continue

    // Consome pontuação final repetida e aspas/parênteses de fechamento.
    let j = i + 1
    while (j < text.length && /[.!?…"'”’»)\]]/.test(text[j]!)) j++
    if (j < text.length && !/\s/.test(text[j]!)) continue // ex.: "3.14", "exemplo.com"

    if (ch === '.') {
      const before = text.slice(start, i)
      const lastWord = before.match(/([\p{L}.]+)$/u)?.[1] ?? ''
      const lower = lastWord.toLocaleLowerCase()
      if (abbreviations.has(lower) || abbreviations.has(lower.replace(/\.$/, ''))) continue
      // Iniciais: "J. R. R. Tolkien"
      if (/^\p{Lu}$/u.test(lastWord)) continue
    }

    // A próxima frase precisa começar após espaço.
    push(j)
    i = j - 1
  }
  push(text.length)
  return sentences
}

/** Associa cada token à sua frase. */
export function tokenize(text: string, sentences: Sentence[], skip?: Range[]): Token[] {
  const words = tokenizeWords(text, skip)
  const tokens: Token[] = []
  let s = 0
  for (const w of words) {
    while (s < sentences.length - 1 && w.offset >= sentences[s]!.end) s++
    tokens.push({ ...w, sentence: s })
  }
  return tokens
}

/** Divide o texto em parágrafos com seus deslocamentos. */
export function splitParagraphs(text: string): { offset: number, text: string }[] {
  const out: { offset: number, text: string }[] = []
  const re = /[^\n]+/g
  for (const m of text.matchAll(re)) {
    if (m[0].trim()) out.push({ offset: m.index!, text: m[0] })
  }
  return out
}

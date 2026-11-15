import { languageOf } from '../languages'
import type { VariantCode } from '../types'
import type { ReadabilityLevel } from './readability'
import { readabilityLevel } from './readability'
import { splitParagraphs, splitSentences, tokenizeWords } from './tokenize'

export interface TextStats {
  characters: number
  charactersNoSpaces: number
  words: number
  sentences: number
  paragraphs: number
  avgWordsPerSentence: number
  /** Segundos (≈ 230 palavras por minuto). */
  readingTime: number
  readability: { score: number, formula: string, level: ReadabilityLevel } | null
}

export function computeStats(text: string, variant: VariantCode): TextStats {
  const language = languageOf(variant)
  const words = tokenizeWords(text).filter(t => /\p{L}/u.test(t.value))
  const sentences = splitSentences(text, language.abbreviations).filter(s => s.words > 0)
  const paragraphs = splitParagraphs(text).length
  const syllables = words.reduce((acc, w) => acc + language.syllables(w.value), 0)
  const sentenceCount = Math.max(1, sentences.length)

  let readability: TextStats['readability'] = null
  if (words.length >= 30) {
    const r = language.readability({ words: words.length, sentences: sentenceCount, syllables })
    readability = { ...r, level: readabilityLevel(r.score) }
  }

  return {
    characters: text.length,
    charactersNoSpaces: text.replace(/\s/g, '').length,
    words: words.length,
    sentences: sentences.length,
    paragraphs,
    avgWordsPerSentence: words.length ? Math.round((words.length / sentenceCount) * 10) / 10 : 0,
    readingTime: Math.round((words.length / 230) * 60),
    readability,
  }
}

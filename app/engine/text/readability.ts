/**
 * Contagem de sílabas e índices de legibilidade.
 *
 * - Português: Índice de Flesch adaptado (Martins et al., 1996).
 * - Espanhol: Perspicuidade de Szigriszt-Pazos (base do INFLESZ).
 * - Inglês: Flesch Reading Ease.
 *
 * A contagem de sílabas é heurística (precisão típica > 90%), adequada para
 * índices de legibilidade, que já são estimativas.
 */

const STRONG = new Set('aeoáéóâêôãõàèòy')
const ACCENTED_WEAK = new Set('íúìùï')
const WEAK = new Set('iuü')

function isVowel(ch: string) {
  return STRONG.has(ch) || WEAK.has(ch) || ACCENTED_WEAK.has(ch)
}

/** Sílabas em português e espanhol (núcleos vocálicos com ditongos e hiatos). */
export function romanceSyllables(word: string): number {
  const w = word
    .toLocaleLowerCase()
    // "qu"/"gu" antes de e/i: o "u" é mudo ("que", "guerra").
    .replace(/([qg])u(?=[eiéíêè])/g, '$1')
  let count = 0
  let i = 0
  while (i < w.length) {
    if (!isVowel(w[i]!)) {
      i++
      continue
    }
    let group = ''
    while (i < w.length && isVowel(w[i]!)) group += w[i++]
    count += 1
    for (let j = 1; j < group.length; j++) {
      const a = group[j - 1]!
      const b = group[j]!
      const aStrong = STRONG.has(a) || ACCENTED_WEAK.has(a)
      const bStrong = STRONG.has(b) || ACCENTED_WEAK.has(b)
      // Hiato: duas vogais fortes ou vogal fraca acentuada.
      if (aStrong && bStrong) count++
    }
  }
  return Math.max(1, count)
}

/** Sílabas em inglês (heurística clássica com "e" mudo e terminações). */
export function englishSyllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 1
  if (w.length <= 3) return 1
  w = w
    .replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '')
  const groups = w.match(/[aeiouy]+/g)
  let count = groups ? groups.length : 1
  if (/[^aeiou]le$/.test(word.toLowerCase())) count++
  return Math.max(1, count)
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

export function fleschPortuguese(s: { words: number, sentences: number, syllables: number }) {
  return clamp(248.835 - 1.015 * (s.words / s.sentences) - 84.6 * (s.syllables / s.words))
}

export function szigrisztPazos(s: { words: number, sentences: number, syllables: number }) {
  return clamp(206.835 - 62.3 * (s.syllables / s.words) - s.words / s.sentences)
}

export function fleschEnglish(s: { words: number, sentences: number, syllables: number }) {
  return clamp(206.835 - 1.015 * (s.words / s.sentences) - 84.6 * (s.syllables / s.words))
}

export type ReadabilityLevel = 'very-easy' | 'easy' | 'fairly-easy' | 'standard' | 'fairly-difficult' | 'difficult' | 'very-difficult'

export function readabilityLevel(score: number): ReadabilityLevel {
  if (score >= 90) return 'very-easy'
  if (score >= 80) return 'easy'
  if (score >= 70) return 'fairly-easy'
  if (score >= 60) return 'standard'
  if (score >= 50) return 'fairly-difficult'
  if (score >= 30) return 'difficult'
  return 'very-difficult'
}

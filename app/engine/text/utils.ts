/**
 * Utilitários de texto compartilhados pelas regras e pela interface.
 */

/** Letras Unicode (inclui acentuadas) e dígitos. */
export const LETTER = '\\p{L}\\p{M}'
export const WORD_CHAR = `[${LETTER}\\p{N}]`

/** Fronteiras de palavra compatíveis com Unicode (o `\b` do JS só entende ASCII). */
export const WB_START = `(?<![${LETTER}\\p{N}_-])`
export const WB_END = `(?![${LETTER}\\p{N}_])`

const UNICODE_BOUNDARY = '(?:(?<![\\p{L}\\p{M}\\p{N}_])(?=[\\p{L}\\p{M}\\p{N}_])|(?<=[\\p{L}\\p{M}\\p{N}_])(?![\\p{L}\\p{M}\\p{N}_]))'

/**
 * Substitui `\b` (que só entende ASCII) por uma fronteira de palavra Unicode,
 * para que "você\b" e "série\b" funcionem.
 */
export function unicodeBoundaries(source: string): string {
  return source.replace(/(?<!\\)\\b/g, UNICODE_BOUNDARY)
}

/** Versão de `RegExp` com `\b` compatível com Unicode (flag `u` obrigatória). */
export function uRegex(source: string | RegExp, flags?: string): RegExp {
  const src = typeof source === 'string' ? source : source.source
  const f = new Set((flags ?? (typeof source === 'string' ? '' : source.flags)).split(''))
  f.add('u')
  return new RegExp(unicodeBoundaries(src), [...f].join(''))
}

/**
 * Cria uma RegExp com fronteiras de palavra Unicode em volta do padrão.
 * Flags padrão: global, Unicode e sem diferenciar maiúsculas.
 */
export function wordRegex(pattern: string, flags = 'giu'): RegExp {
  return new RegExp(`${WB_START}(?:${unicodeBoundaries(pattern)})${WB_END}`, flags)
}

/** Escapa caracteres especiais de RegExp. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Une uma lista de palavras/expressões em uma alternância de RegExp (maiores primeiro). */
export function alternation(words: readonly string[]): string {
  return [...words]
    .sort((a, b) => b.length - a.length)
    .map(w => escapeRegex(w).replace(/ /g, '\\s+'))
    .join('|')
}

export function isUpperCase(value: string): boolean {
  return value === value.toLocaleUpperCase() && value !== value.toLocaleLowerCase()
}

export function isCapitalized(value: string): boolean {
  const first = value.charAt(0)
  return first !== first.toLocaleLowerCase() && first === first.toLocaleUpperCase()
}

export function capitalize(value: string): string {
  return value.charAt(0).toLocaleUpperCase() + value.slice(1)
}

/**
 * Ajusta a capitalização da sugestão para seguir a do trecho original
 * ("Voce" -> "Você", "VOCE" -> "VOCÊ").
 */
export function matchCase(original: string, replacement: string): string {
  if (!original || !replacement) return replacement
  if (original.length > 1 && isUpperCase(original)) return replacement.toLocaleUpperCase()
  if (isCapitalized(original)) return capitalize(replacement)
  return replacement
}

/** Normaliza apóstrofos tipográficos. */
export function normalizeApostrophes(value: string): string {
  return value.replace(/[’ʼ`´]/g, '\'')
}

/** Hash rápido (FNV-1a 32 bits) — usado como chave de cache. */
export function hashString(value: string): string {
  let hash = 0x811C9DC5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

/** Tamanho do texto em bytes UTF-8. */
export function utf8Length(value: string): number {
  let bytes = 0
  for (const char of value) {
    const code = char.codePointAt(0)!
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

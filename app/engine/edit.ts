/**
 * Operações de edição sobre o texto e os problemas encontrados.
 */
import { overlaps } from './merge'
import type { Issue } from './types'

export interface TextChange {
  offset: number
  /** Quantidade de caracteres removidos. */
  removed: number
  /** Texto inserido. */
  inserted: string
}

/** Descobre a alteração mínima entre dois textos (prefixo/sufixo comuns). */
export function diffTexts(before: string, after: string): TextChange | null {
  if (before === after) return null
  let start = 0
  const max = Math.min(before.length, after.length)
  while (start < max && before.charCodeAt(start) === after.charCodeAt(start)) start++
  let endBefore = before.length
  let endAfter = after.length
  while (endBefore > start && endAfter > start && before.charCodeAt(endBefore - 1) === after.charCodeAt(endAfter - 1)) {
    endBefore--
    endAfter--
  }
  return { offset: start, removed: endBefore - start, inserted: after.slice(start, endAfter) }
}

/**
 * Reposiciona os problemas após uma edição, para que os destaques
 * acompanhem o texto enquanto a nova verificação não termina.
 * Problemas tocados pela edição (ou cujo trecho mudou) são descartados.
 */
export function shiftIssues(issues: Issue[], change: TextChange, newText: string): Issue[] {
  const delta = change.inserted.length - change.removed
  const editEnd = change.offset + change.removed
  const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{M}\p{N}]/u.test(ch)
  const out: Issue[] = []
  for (const issue of issues) {
    const end = issue.offset + issue.length
    let offset: number
    if (end <= change.offset) offset = issue.offset
    else if (issue.offset >= editEnd) offset = issue.offset + delta
    else continue // sobreposição com a edição
    if (newText.slice(offset, offset + issue.length) !== issue.text) continue
    // Uma palavra marcada não pode ter "grudado" em letras novas.
    if (isWordChar(issue.text[0]) && isWordChar(newText[offset - 1])) continue
    if (isWordChar(issue.text[issue.length - 1]) && isWordChar(newText[offset + issue.length])) continue
    out.push(offset === issue.offset ? issue : { ...issue, offset })
  }
  return out
}

export function applyReplacement(text: string, issue: Pick<Issue, 'offset' | 'length'>, replacement: string): { text: string, change: TextChange } {
  const change = { offset: issue.offset, removed: issue.length, inserted: replacement }
  return {
    text: text.slice(0, issue.offset) + replacement + text.slice(issue.offset + issue.length),
    change,
  }
}

/**
 * Aplica a primeira sugestão de cada problema (do fim para o começo, para
 * não invalidar os deslocamentos), ignorando sobreposições.
 */
export function applyAll(text: string, issues: Issue[]): { text: string, applied: number } {
  const candidates = issues
    .filter(i => i.replacements.length > 0)
    .sort((a, b) => b.offset - a.offset)
  let result = text
  let applied = 0
  const done: Issue[] = []
  for (const issue of candidates) {
    if (done.some(d => overlaps(d, issue))) continue
    // Garante que o trecho não mudou desde a análise.
    if (result.slice(issue.offset, issue.offset + issue.length) !== issue.text) continue
    result = result.slice(0, issue.offset) + issue.replacements[0] + result.slice(issue.offset + issue.length)
    done.push(issue)
    applied++
  }
  return { text: result, applied }
}

/** Chave usada para "ignorar": mesma regra + mesmo trecho. */
export function ignoreKey(issue: Pick<Issue, 'ruleId' | 'text'>): string {
  return `${issue.ruleId}::${issue.text.toLocaleLowerCase()}`
}

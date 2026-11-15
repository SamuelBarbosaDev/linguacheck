import type { Issue } from './types'

export function overlaps(a: Pick<Issue, 'offset' | 'length'>, b: Pick<Issue, 'offset' | 'length'>): boolean {
  return a.offset < b.offset + b.length && b.offset < a.offset + a.length
}

/**
 * Combina os resultados.
 * - Sem LanguageTool: usa tudo do mecanismo local.
 * - Com LanguageTool: usa o LanguageTool e acrescenta apenas as regras
 *   locais "suplementares" (análises que ele não faz) que não se sobrepõem.
 */
export function mergeIssues(local: Issue[], remote: Issue[] | null): Issue[] {
  if (!remote) return local
  const extra = local.filter(l => l.supplemental && !remote.some(r => overlaps(r, l)))
  return [...remote, ...extra].sort((a, b) => a.offset - b.offset || b.length - a.length)
}

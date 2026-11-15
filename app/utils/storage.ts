/**
 * Acesso seguro ao localStorage: pode estar bloqueado (modo privado,
 * políticas do navegador) — a aplicação continua funcionando sem ele.
 */
const PREFIX = 'linguacheck:'

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  }
  catch {
    return fallback
  }
}

export function writeStorage(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  }
  catch {
    return false
  }
}

export function removeStorage(key: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(PREFIX + key)
  }
  catch {
    /* ignora */
  }
}

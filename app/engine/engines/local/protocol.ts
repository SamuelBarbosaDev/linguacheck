import type { CheckOptions, Issue } from '../../types'

/** Mensagens enviadas ao worker. */
export type WorkerRequest =
  | { type: 'check', id: number, text: string, options: CheckOptions, dictionaryBaseUrl: string }
  | { type: 'suggest', id: number, word: string, variant: CheckOptions['variant'], dictionaryBaseUrl: string }
  | { type: 'preload', id: number, variant: CheckOptions['variant'], dictionaryBaseUrl: string }

/** Mensagens recebidas do worker. */
export type WorkerResponse =
  | { type: 'result', id: number, issues: Issue[], partial: boolean, dictionary: 'ready' | 'loading' | 'error', durationMs: number }
  | { type: 'suggestions', id: number, suggestions: string[] }
  | { type: 'preloaded', id: number, ok: boolean }
  | { type: 'error', id: number, message: string }

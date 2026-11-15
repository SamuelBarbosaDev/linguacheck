/**
 * Orquestrador da revisão: executa os mecanismos em paralelo e emite
 * resultados progressivos (regras locais → ortografia local → LanguageTool).
 *
 * Independe da interface: recebe callbacks e devolve estruturas simples.
 */
import { LanguageToolEngine, LT_MAX_BYTES } from './engines/languagetool/LanguageToolEngine'
import { LocalEngine } from './engines/local/LocalEngine'
import type { DictionaryState } from './engines/local/LocalEngine'
import { mergeIssues } from './merge'
import { utf8Length } from './text/utils'
import type { CheckOptions, EngineErrorCode, Issue, VariantCode } from './types'
import { EngineError } from './types'

export type EngineMode = 'hybrid' | 'local'

export type RemoteState =
  | { status: 'disabled' }
  | { status: 'pending' }
  | { status: 'ok', durationMs: number }
  | { status: 'error', code: EngineErrorCode, message: string }

export interface CheckSnapshot {
  issues: Issue[]
  /** `true` enquanto algum mecanismo ainda não respondeu. */
  running: boolean
  dictionary: DictionaryState
  remote: RemoteState
}

export interface CheckerConfig {
  dictionaryBaseUrl: string
  getLanguageToolUrl: () => string
}

export class Checker {
  readonly local: LocalEngine
  readonly remote: LanguageToolEngine

  constructor(config: CheckerConfig) {
    this.local = new LocalEngine(config.dictionaryBaseUrl)
    this.remote = new LanguageToolEngine(config.getLanguageToolUrl)
  }

  /**
   * Executa uma verificação. `onUpdate` é chamado a cada resultado parcial;
   * a promessa resolve com o resultado final.
   */
  async check(
    text: string,
    options: CheckOptions,
    mode: EngineMode,
    onUpdate: (snapshot: CheckSnapshot) => void,
    signal?: AbortSignal,
    isPublicEndpoint = true,
  ): Promise<CheckSnapshot> {
    let localIssues: Issue[] = []
    let remoteIssues: Issue[] | null = null
    let dictionary: DictionaryState = 'loading'
    let localDone = false
    let remote: RemoteState = { status: mode === 'hybrid' ? 'pending' : 'disabled' }

    const personal = new Set(options.personalWords.map(w => w.toLocaleLowerCase()))
    const filterPersonal = (issues: Issue[]) =>
      personal.size ? issues.filter(i => !(i.category === 'spelling' && personal.has(i.text.toLocaleLowerCase()))) : issues

    const snapshot = (): CheckSnapshot => ({
      issues: filterPersonal(mergeIssues(localIssues, remote.status === 'ok' ? remoteIssues : null)),
      running: !localDone || remote.status === 'pending',
      dictionary,
      remote,
    })
    const emit = () => {
      if (!signal?.aborted) onUpdate(snapshot())
    }

    const localTask = this.local
      .checkDetailed(text, options, signal, (partial) => {
        localIssues = partial.issues
        dictionary = partial.dictionary
        emit()
      })
      .then((result) => {
        localIssues = result.issues
        dictionary = result.dictionary
      })
      .catch((error: unknown) => {
        if (error instanceof EngineError && error.code === 'aborted') throw error
        console.error('[linguacheck] falha na verificação local', error)
        dictionary = 'error'
      })
      .finally(() => {
        localDone = true
        emit()
      })

    let remoteTask: Promise<void> = Promise.resolve()
    if (mode === 'hybrid') {
      if (isPublicEndpoint && utf8Length(text) > LT_MAX_BYTES) {
        remote = { status: 'error', code: 'too-long', message: 'Texto acima de 20 KB: o LanguageTool público não foi usado; a revisão local continua ativa.' }
      }
      else {
        const started = performance.now()
        remoteTask = this.remote
          .check(text, options, signal)
          .then((issues) => {
            remoteIssues = issues
            remote = { status: 'ok', durationMs: performance.now() - started }
          })
          .catch((error: unknown) => {
            if (error instanceof EngineError) {
              if (error.code === 'aborted') throw error
              remote = { status: 'error', code: error.code, message: error.message }
            }
            else {
              remote = { status: 'error', code: 'server', message: String(error) }
            }
          })
          .finally(emit)
      }
    }

    await Promise.all([localTask, remoteTask])
    return snapshot()
  }

  suggest(word: string, variant: VariantCode) {
    return this.local.suggest(word, variant)
  }

  preload(variant: VariantCode) {
    return this.local.preload(variant)
  }

  dispose() {
    this.local.dispose()
  }
}

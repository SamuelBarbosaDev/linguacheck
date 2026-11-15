/**
 * Cliente (thread principal) do worker de revisão local.
 */
import type { CheckEngine, CheckOptions, Issue, VariantCode } from '../../types'
import { EngineError } from '../../types'
import type { WorkerRequest, WorkerResponse } from './protocol'

type Distributive<T> = T extends unknown ? Omit<T, 'id' | 'dictionaryBaseUrl'> : never
type RequestBody = Distributive<WorkerRequest>

interface Pending {
  resolve: (value: WorkerResponse) => void
  reject: (error: Error) => void
  onMessage?: (value: WorkerResponse) => void
}

export type DictionaryState = 'idle' | 'loading' | 'ready' | 'error'

export interface LocalCheckResult {
  issues: Issue[]
  dictionary: DictionaryState
  durationMs: number
}

export class LocalEngine implements CheckEngine {
  readonly id = 'local' as const
  private worker?: Worker
  private seq = 0
  private pending = new Map<number, Pending>()
  private workerFailed = false

  constructor(private dictionaryBaseUrl: string) {}

  private getWorker(): Worker | undefined {
    if (this.workerFailed || typeof Worker === 'undefined') return undefined
    if (!this.worker) {
      try {
        this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'linguacheck-local' })
        this.worker.addEventListener('message', (e: MessageEvent<WorkerResponse>) => this.onMessage(e.data))
        this.worker.addEventListener('error', (e) => {
          console.error('[linguacheck] erro no worker', e)
          this.workerFailed = true
          for (const p of this.pending.values()) p.reject(new EngineError('unavailable', 'O verificador local não pôde ser iniciado.'))
          this.pending.clear()
          this.worker?.terminate()
          this.worker = undefined
        })
      }
      catch (error) {
        console.error('[linguacheck] não foi possível criar o worker', error)
        this.workerFailed = true
        return undefined
      }
    }
    return this.worker
  }

  private onMessage(msg: WorkerResponse) {
    const pending = this.pending.get(msg.id)
    if (!pending) return
    if (msg.type === 'error') {
      this.pending.delete(msg.id)
      pending.reject(new Error(msg.message))
      return
    }
    if (msg.type === 'result' && msg.partial) {
      pending.onMessage?.(msg)
      return
    }
    this.pending.delete(msg.id)
    pending.resolve(msg)
  }

  private send(body: RequestBody, signal?: AbortSignal, onMessage?: (msg: WorkerResponse) => void): Promise<WorkerResponse> {
    const worker = this.getWorker()
    if (!worker) return Promise.reject(new EngineError('unavailable', 'Web Workers indisponíveis neste navegador.'))
    const id = ++this.seq
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, onMessage })
      signal?.addEventListener('abort', () => {
        if (this.pending.delete(id)) reject(new EngineError('aborted', 'Verificação cancelada.'))
      }, { once: true })
      worker.postMessage({ ...body, id, dictionaryBaseUrl: this.dictionaryBaseUrl } as WorkerRequest)
    })
  }

  /** Verificação completa; `onPartial` recebe o resultado sem ortografia enquanto o dicionário carrega. */
  async checkDetailed(text: string, options: CheckOptions, signal?: AbortSignal, onPartial?: (r: LocalCheckResult) => void): Promise<LocalCheckResult> {
    try {
      const msg = await this.send({ type: 'check', text, options }, signal, (partial) => {
        if (partial.type === 'result') onPartial?.({ issues: partial.issues, dictionary: 'loading', durationMs: partial.durationMs })
      })
      if (msg.type !== 'result') throw new Error('Resposta inesperada do worker.')
      return { issues: msg.issues, dictionary: msg.dictionary, durationMs: msg.durationMs }
    }
    catch (error) {
      if (error instanceof EngineError && error.code === 'unavailable') {
        // Sem worker: roda as regras (sem ortografia) na thread principal.
        const { analyze } = await import('./analyze')
        const started = performance.now()
        return { issues: analyze(text, options), dictionary: 'error', durationMs: performance.now() - started }
      }
      throw error
    }
  }

  async check(text: string, options: CheckOptions, signal?: AbortSignal): Promise<Issue[]> {
    return (await this.checkDetailed(text, options, signal)).issues
  }

  async suggest(word: string, variant: VariantCode): Promise<string[]> {
    const msg = await this.send({ type: 'suggest', word, variant })
    return msg.type === 'suggestions' ? msg.suggestions : []
  }

  async preload(variant: VariantCode): Promise<boolean> {
    try {
      const msg = await this.send({ type: 'preload', variant })
      return msg.type === 'preloaded' && msg.ok
    }
    catch {
      return false
    }
  }

  dispose() {
    this.worker?.terminate()
    this.worker = undefined
    this.pending.clear()
  }
}

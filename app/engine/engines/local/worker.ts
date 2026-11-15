/// <reference lib="webworker" />
/**
 * Web Worker da revisão local.
 *
 * Carrega o Hunspell (compilado para WebAssembly) e os dicionários sob
 * demanda, e executa as regras do idioma fora da thread principal — a
 * interface continua fluida mesmo com textos longos.
 */
import { loadModule } from 'hunspell-asm'
import { VARIANTS } from '../../languages'
import type { Speller } from '../../rules/types'
import type { VariantCode } from '../../types'
import { analyze } from './analyze'
import type { WorkerRequest, WorkerResponse } from './protocol'

declare const self: DedicatedWorkerGlobalScope

type Factory = Awaited<ReturnType<typeof loadModule>>

let factoryPromise: Promise<Factory> | undefined
const spellers = new Map<string, Promise<Speller>>()
const ready = new Map<string, Speller>()
const failed = new Set<string>()
const suggestionCache = new Map<string, string[]>()

function post(message: WorkerResponse) {
  self.postMessage(message)
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} ao baixar ${url}`)
  return new Uint8Array(await response.arrayBuffer())
}

function loadSpeller(variant: VariantCode, baseUrl: string): Promise<Speller> {
  const dictionary = VARIANTS[variant].dictionary
  let promise = spellers.get(dictionary)
  if (!promise) {
    promise = (async () => {
      factoryPromise ??= loadModule()
      const [factory, aff, dic] = await Promise.all([
        factoryPromise,
        fetchBytes(`${baseUrl}${dictionary}.aff`),
        fetchBytes(`${baseUrl}${dictionary}.dic`),
      ])
      const affPath = factory.mountBuffer(aff, `${dictionary}.aff`)
      const dicPath = factory.mountBuffer(dic, `${dictionary}.dic`)
      const hunspell = factory.create(affPath, dicPath)
      const speller: Speller = {
        spell: word => hunspell.spell(word),
        suggest: word => hunspell.suggest(word),
      }
      ready.set(dictionary, speller)
      failed.delete(dictionary)
      return speller
    })()
    promise.catch(() => {
      spellers.delete(dictionary)
      failed.add(dictionary)
    })
    spellers.set(dictionary, promise)
  }
  return promise
}

async function handle(msg: WorkerRequest) {
  switch (msg.type) {
    case 'check': {
      const dictionary = VARIANTS[msg.options.variant].dictionary
      const started = performance.now()
      const existing = ready.get(dictionary)
      if (existing) {
        const issues = analyze(msg.text, msg.options, { speller: existing, suggestionCache })
        post({ type: 'result', id: msg.id, issues, partial: false, dictionary: 'ready', durationMs: performance.now() - started })
        return
      }
      // Dicionário ainda não carregado: devolve as regras imediatamente e
      // completa com a ortografia quando o download terminar.
      const partial = analyze(msg.text, msg.options, {})
      post({ type: 'result', id: msg.id, issues: partial, partial: true, dictionary: 'loading', durationMs: performance.now() - started })
      try {
        const speller = await loadSpeller(msg.options.variant, msg.dictionaryBaseUrl)
        const issues = analyze(msg.text, msg.options, { speller, suggestionCache })
        post({ type: 'result', id: msg.id, issues, partial: false, dictionary: 'ready', durationMs: performance.now() - started })
      }
      catch (error) {
        console.error('[linguacheck] falha ao carregar dicionário', error)
        post({ type: 'result', id: msg.id, issues: partial, partial: false, dictionary: 'error', durationMs: performance.now() - started })
      }
      return
    }
    case 'suggest': {
      const key = `${msg.variant}:${msg.word}`
      let suggestions = suggestionCache.get(key)
      if (!suggestions) {
        const speller = await loadSpeller(msg.variant, msg.dictionaryBaseUrl)
        suggestions = speller.suggest(msg.word).slice(0, 5)
        suggestionCache.set(key, suggestions)
      }
      post({ type: 'suggestions', id: msg.id, suggestions })
      return
    }
    case 'preload': {
      try {
        await loadSpeller(msg.variant, msg.dictionaryBaseUrl)
        post({ type: 'preloaded', id: msg.id, ok: true })
      }
      catch {
        post({ type: 'preloaded', id: msg.id, ok: false })
      }
    }
  }
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  handle(event.data).catch((error: unknown) => {
    post({ type: 'error', id: event.data.id, message: error instanceof Error ? error.message : String(error) })
  })
})

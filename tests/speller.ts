import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadModule } from 'hunspell-asm'
import type { Speller } from '~/engine/rules/types'

const dir = fileURLToPath(new URL('../public/dictionaries/', import.meta.url))
let factory: Awaited<ReturnType<typeof loadModule>> | undefined
const cache = new Map<string, Speller>()

/** Carrega o Hunspell (WASM) com os mesmos dicionários usados no navegador. */
export async function getSpeller(dictionary: string): Promise<Speller> {
  factory ??= await loadModule()
  const hit = cache.get(dictionary)
  if (hit) return hit
  const aff = factory.mountBuffer(readFileSync(`${dir}${dictionary}.aff`), `${dictionary}.aff`)
  const dic = factory.mountBuffer(readFileSync(`${dir}${dictionary}.dic`), `${dictionary}.dic`)
  const h = factory.create(aff, dic)
  const speller: Speller = { spell: w => h.spell(w), suggest: w => h.suggest(w) }
  cache.set(dictionary, speller)
  return speller
}

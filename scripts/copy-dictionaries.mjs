/**
 * Copia os dicionários Hunspell (pacotes `dictionary-*` do npm) para
 * `public/dictionaries/`, de onde o Web Worker os baixa sob demanda.
 *
 * Executado automaticamente no `postinstall`. Os arquivos gerados não são
 * versionados (veja .gitignore).
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const target = join(root, 'public', 'dictionaries')

/** id público do dicionário -> pacote npm */
const DICTIONARIES = {
  'pt-BR': 'dictionary-pt',
  'pt-PT': 'dictionary-pt-pt',
  'en-US': 'dictionary-en',
  'en-GB': 'dictionary-en-gb',
  'es': 'dictionary-es',
  'es-AR': 'dictionary-es-ar',
}

mkdirSync(target, { recursive: true })

let copied = 0
for (const [id, pkg] of Object.entries(DICTIONARIES)) {
  const dir = join(root, 'node_modules', pkg)
  if (!existsSync(dir)) {
    console.warn(`[dictionaries] pacote ${pkg} não encontrado — rode "npm install".`)
    continue
  }
  copyFileSync(join(dir, 'index.aff'), join(target, `${id}.aff`))
  copyFileSync(join(dir, 'index.dic'), join(target, `${id}.dic`))
  const license = ['license', 'LICENSE', 'license.md'].map(f => join(dir, f)).find(existsSync)
  if (license) copyFileSync(license, join(target, `${id}.LICENSE.txt`))
  const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  console.log(`[dictionaries] ${id} <- ${pkg}@${version}`)
  copied++
}

if (copied === 0) process.exitCode = 1

// https://nuxt.com/docs/api/configuration/nuxt-config
import type { Plugin } from 'vite'

/**
 * O build ESM de `hunspell-asm`/`emscripten-wasm-loader` importa módulos
 * CommonJS como namespace e depois os chama como função, o que é inválido
 * em ESM e quebra no navegador:
 *  - `import * as nanoid from 'nanoid'` → substituído por um gerador local;
 *  - `import * as runtime from './lib/node/hunspell'` (UMD do Emscripten)
 *    → trocado por import default.
 */
function fixHunspellInterop(): Plugin {
  const target = /node_modules[\\/](?:hunspell-asm|emscripten-wasm-loader)[\\/].*\.js$/
  const shim = 'const nanoid = (size = 21) => { const a = "useandom26T198340PX75pxJACKVERYMINDBUSHWOLFGQZbfghjklqvwyzrict"; let id = ""; const bytes = crypto.getRandomValues(new Uint8Array(size)); for (let i = 0; i < size; i++) id += a[bytes[i] & 63]; return id; };'
  return {
    name: 'linguacheck:fix-hunspell-interop',
    enforce: 'pre',
    transform(code, id) {
      if (!target.test(id)) return null
      const fixed = code
        .replace(/import \* as nanoid from ['"]nanoid['"];?/, shim)
        .replace(/import \* as runtime from (['"]\.\/lib\/node\/hunspell['"])/, 'import runtime from $1')
      return fixed === code ? null : { code: fixed, map: null }
    },
  }
}

const baseURL = process.env.NUXT_APP_BASE_URL || '/'
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://samuelbarbosadev.github.io/linguacheck').replace(/\/$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: false },

  // Site 100% estático: as páginas são pré-renderizadas no `nuxt generate`
  // (bom para SEO) e toda a revisão acontece no navegador.
  ssr: true,

  components: [{ path: '~/components', pathPrefix: false }],

  css: ['@fontsource-variable/inter', '~/assets/css/main.css'],

  app: {
    baseURL,
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      titleTemplate: '%s',
      meta: [
        { name: 'theme-color', content: '#0066CC' },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${baseURL}favicon.svg` },
      ],
    },
  },

  runtimeConfig: {
    public: {
      siteUrl,
      /** Endpoint padrão da API pública do LanguageTool (sem chave). */
      languageToolUrl: 'https://api.languagetool.org/v2',
    },
  },

  nitro: {
    preset: 'static',
    prerender: {
      routes: ['/', '/sobre'],
      crawlLinks: true,
    },
  },

  vite: {
    plugins: [fixHunspellInterop()],
    worker: { format: 'es', plugins: () => [fixHunspellInterop()] },
    optimizeDeps: { include: ['diff'] },
  },

  typescript: {
    strict: true,
  },
})

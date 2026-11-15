/**
 * Registro de idiomas. Para adicionar um idioma novo:
 *  1. crie `languages/<código>/index.ts` exportando um `LanguageDefinition`;
 *  2. inclua-o em `LANGUAGES` abaixo;
 *  3. adicione o dicionário Hunspell em `scripts/copy-dictionaries.mjs`;
 *  4. acrescente palavras indicativas em `detect.ts`.
 */
import type { LanguageCode, VariantCode } from '../types'
import type { LanguageDefinition, VariantDefinition } from '../rules/types'
import { english } from './en'
import { spanish } from './es'
import { portuguese } from './pt'

export const LANGUAGES: Record<LanguageCode, LanguageDefinition> = {
  pt: portuguese,
  en: english,
  es: spanish,
}

export const LANGUAGE_LIST: LanguageDefinition[] = Object.values(LANGUAGES)

export const VARIANTS: Record<VariantCode, VariantDefinition> = Object.fromEntries(
  LANGUAGE_LIST.flatMap(l => l.variants.map(v => [v.code, v])),
) as Record<VariantCode, VariantDefinition>

export function languageOf(variant: VariantCode): LanguageDefinition {
  return LANGUAGES[VARIANTS[variant].language]
}

export function isVariantCode(value: unknown): value is VariantCode {
  return typeof value === 'string' && value in VARIANTS
}

export const DEFAULT_VARIANTS: Record<LanguageCode, VariantCode> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-419',
}

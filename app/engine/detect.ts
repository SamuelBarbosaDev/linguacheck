/**
 * Detecção de idioma e variante executada no navegador.
 *
 * Usa a frequência de palavras funcionais (altamente discriminativas entre
 * português, inglês e espanhol) combinada com marcas ortográficas próprias
 * de cada idioma (ã/õ/ç, ñ/¿/¡, apóstrofos ingleses). Para a variante,
 * procura marcas regionais (vocabulário, ortografia, voseo, "estar a +
 * infinitivo").
 */
import type { LanguageCode, VariantCode } from './types'
import { uRegex } from './text/utils'

const MARKERS: Record<LanguageCode, string[]> = {
  pt: ['não', 'que', 'de', 'é', 'um', 'uma', 'os', 'as', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'para', 'com', 'você', 'eu', 'ele', 'ela', 'mas', 'mais', 'muito', 'também', 'são', 'está', 'isso', 'esse', 'essa', 'pelo', 'pela', 'nós', 'meu', 'minha', 'seu', 'sua', 'ao', 'aos', 'à', 'então', 'já', 'ou', 'quando', 'foi', 'tem', 'só', 'bem', 'onde', 'porque', 'há', 'ainda', 'até', 'depois', 'hoje', 'obrigado', 'olá', 'tudo'],
  es: ['que', 'de', 'el', 'la', 'los', 'las', 'del', 'en', 'un', 'una', 'por', 'para', 'con', 'no', 'es', 'y', 'muy', 'pero', 'más', 'también', 'está', 'son', 'yo', 'él', 'ella', 'usted', 'ustedes', 'nosotros', 'mi', 'su', 'al', 'lo', 'le', 'les', 'esto', 'eso', 'como', 'cuando', 'fue', 'tiene', 'hay', 'pues', 'donde', 'porque', 'todavía', 'hasta', 'después', 'hoy', 'gracias', 'hola', 'todo', 'ya', 'sí'],
  en: ['the', 'and', 'of', 'to', 'is', 'in', 'that', 'it', 'you', 'for', 'was', 'with', 'on', 'are', 'this', 'be', 'have', 'not', 'but', 'they', 'at', 'he', 'she', 'we', 'his', 'her', 'from', 'by', 'or', 'an', 'will', 'my', 'all', 'would', 'there', 'their', 'what', 'so', 'if', 'about', 'which', 'when', 'can', 'just', 'do', 'your', 'been', 'has', 'were', 'very', 'thank', 'hello', 'i'],
}

const WEIGHTS: Record<LanguageCode, Map<string, number>> = {
  pt: new Map(),
  es: new Map(),
  en: new Map(),
}
for (const lang of Object.keys(MARKERS) as LanguageCode[]) {
  const others = (Object.keys(MARKERS) as LanguageCode[]).filter(l => l !== lang)
  for (const w of MARKERS[lang]) {
    // Palavras compartilhadas ("que", "de", "no") pesam menos.
    const shared = others.filter(o => MARKERS[o].includes(w)).length
    WEIGHTS[lang].set(w, shared ? 0.35 : 1)
  }
}

const CHAR_HINTS: [LanguageCode, RegExp, number][] = [
  ['pt', uRegex(/[ãõ]/g), 1.5],
  ['pt', uRegex(/ç/g), 1],
  ['pt', uRegex(/ções\b|ção\b/g), 2],
  ['pt', uRegex(/\b\p{L}+(?:inho|inha|mente)\b/gu), 0.2],
  ['es', uRegex(/ñ/g), 1.5],
  ['es', uRegex(/[¿¡]/g), 3],
  ['es', uRegex(/ción\b|ciones\b/g), 2],
  ['en', uRegex(/\b\p{L}+'(?:s|t|re|ll|ve|d|m)\b/gu), 1.2],
  ['en', uRegex(/\b\p{L}+(?:ing|tion)\b/gu), 0.5],
  ['en', uRegex(/\bw\p{L}+/gu), 0.1],
]

export interface DetectionResult {
  language: LanguageCode
  /** 0..1 */
  confidence: number
  variant?: VariantCode
}

export function detectLanguage(text: string): DetectionResult | null {
  const sample = text.slice(0, 5000).toLocaleLowerCase()
  const words = sample.match(/[\p{L}']+/gu) ?? []
  if (words.length < 3) return null

  const scores: Record<LanguageCode, number> = { pt: 0, es: 0, en: 0 }
  for (const w of words) {
    for (const lang of Object.keys(scores) as LanguageCode[]) {
      scores[lang] += WEIGHTS[lang].get(w) ?? 0
    }
  }
  for (const [lang, re, weight] of CHAR_HINTS) {
    scores[lang] += (sample.match(re)?.length ?? 0) * weight
  }

  const ranked = (Object.entries(scores) as [LanguageCode, number][]).sort((a, b) => b[1] - a[1])
  const [best, second] = ranked
  if (!best || best[1] < 1.5) return null
  const total = ranked.reduce((acc, [, s]) => acc + s, 0)
  const margin = (best[1] - second![1]) / Math.max(best[1], 1)
  const confidence = Math.min(1, (best[1] / total) * 0.6 + margin * 0.6)
  return { language: best[0], confidence, variant: detectVariant(best[0], sample) }
}

const VARIANT_HINTS: Record<LanguageCode, [VariantCode, RegExp, number][]> = {
  pt: [
    ['pt-BR', uRegex(/\b(você|vocês|ônibus|trem|celular|banheiro|geladeira|equipe|registro|de fato|usuário|arquivo|tela|gerúndio|tô|cê|pra gente|a gente|legal|ótimo|econômico|gênero|tênis|fenômeno|bebê|acadêmico)\b/gu), 1],
    ['pt-BR', uRegex(/\b(estou|está|estamos|estão|estava)\s+\p{L}+(ando|endo|indo)\b/gu), 1.5],
    ['pt-PT', uRegex(/\b(autocarro|comboio|telemóvel|casa de banho|frigorífico|equipa|registo|de facto|utilizador|ficheiro|ecrã|rapariga|miúdo|fixe|bué|económico|género|ténis|fenómeno|bebé|académico|receção|ação|facto|contacto)\b/gu), 1],
    ['pt-PT', uRegex(/\b(estou|está|estamos|estão|estava)\s+a\s+\p{L}+(ar|er|ir)\b/gu), 1.5],
    ['pt-PT', uRegex(/\b\p{L}+-(?:se|me|te|lhe|o|a)\b/gu), 0.15],
  ],
  en: [
    ['en-US', uRegex(/\b\p{L}+(?:ize|izes|ized|izing|ization|or|ors)\b/gu), 0.25],
    ['en-US', uRegex(/\b(color|favorite|center|theater|program|analyze|apartment|elevator|truck|vacation|gotten|mom|gas|fall|cookie)\b/gu), 1],
    ['en-GB', uRegex(/\b\p{L}+(?:ise|ises|ised|ising|isation|our|ours)\b/gu), 0.3],
    ['en-GB', uRegex(/\b(colour|favourite|centre|theatre|programme|analyse|flat|lift|lorry|holiday|whilst|amongst|mum|petrol|autumn|biscuit|realise|travelled)\b/gu), 1],
  ],
  es: [
    ['es-ES', uRegex(/\b(vosotros|vosotras|habéis|tenéis|sois|estáis|queréis|podéis|ordenador|móvil|coche|zumo|patata|vale|guay|tío|conducir|piso)\b/gu), 1],
    ['es-AR', uRegex(/\b(vos|sos|tenés|podés|querés|sabés|decís|che|pibe|laburo|boludo|re)\b/gu), 1.2],
    ['es-419', uRegex(/\b(ustedes|computadora|celular|carro|auto|jugo|papa|manejar|lentes|chévere|chido|departamento|ahorita)\b/gu), 0.8],
  ],
}

export function detectVariant(language: LanguageCode, lowerText: string): VariantCode | undefined {
  const scores = new Map<VariantCode, number>()
  for (const [variant, re, weight] of VARIANT_HINTS[language]) {
    scores.set(variant, (scores.get(variant) ?? 0) + (lowerText.match(re)?.length ?? 0) * weight)
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1])
  if (!ranked.length || ranked[0]![1] < 1) return undefined
  if (ranked[1] && ranked[0]![1] - ranked[1][1] < 0.75) return undefined
  return ranked[0]![0]
}

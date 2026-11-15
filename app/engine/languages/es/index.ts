/**
 * Español (España, Latinoamérica y Río de la Plata).
 *
 * Reglas: signos de apertura ¿ ¡, tildes diacríticas en interrogativos,
 * haber impersonal, dequeísmo/queísmo, "a/ha + participio", "el agua",
 * concordancia sujeto–verbo y nominal, redundancias, registro informal,
 * léxico regional y voseo.
 */
import { agreementRule, patternRule, phraseRule, previousWord } from '../../rules/helpers'
import type { Paradigm } from '../../rules/helpers'
import { createCommonRules, pluralAgreementRule } from '../../rules/common'
import type { CommonMessages, LanguageDefinition, Rule, RuleMatch } from '../../rules/types'
import { romanceSyllables, szigrisztPazos } from '../../text/readability'
import { inRanges } from '../../text/tokenize'
import { matchCase } from '../../text/utils'

const messages: CommonMessages = {
  categoryTitles: { spelling: 'Ortografía', grammar: 'Gramática', punctuation: 'Puntuación', style: 'Estilo' },
  spelling: {
    title: 'Posible error ortográfico',
    message: w => `La palabra «${w}» no se encuentra en el diccionario.`,
  },
  doubleSpace: 'Hay más de un espacio entre las palabras.',
  spaceBeforePunctuation: 'No se escribe espacio antes de este signo de puntuación.',
  missingSpaceAfter: 'Falta un espacio después del signo de puntuación.',
  repeatedPunctuation: 'Signo de puntuación repetido.',
  exaggeratedPunctuation: 'La puntuación repetida resulta informal. Use un solo signo.',
  wordRepetition: w => (w ? `La palabra «${w}» está repetida.` : 'Palabra repetida.'),
  sentenceCapital: 'La oración debe comenzar con mayúscula.',
  unbalancedParenthesis: 'Paréntesis o corchete sin su pareja.',
  unbalancedQuotes: 'Comillas sin su pareja.',
  longSentence: n => `Esta oración tiene ${n} palabras. Las oraciones largas dificultan la lectura; considere dividirla.`,
  repeatedWordNearby: w => `La palabra «${w}» se usó hace poco. Considere un sinónimo para evitar la repetición.`,
  missingFinalPunctuation: 'El párrafo termina sin puntuación final.',
  spaceInsideBrackets: 'No se escribe espacio después de abrir ni antes de cerrar un paréntesis.',
  dash: 'Para incisos, use la raya (—) en lugar del guion.',
  titles: {
    whitespace: 'Espaciado',
    punctuation: 'Puntuación',
    repetition: 'Repetición',
    capitalization: 'Mayúsculas',
    brackets: 'Paréntesis y comillas',
    longSentence: 'Oración larga',
    style: 'Estilo',
  },
}

const ABBREVIATIONS = new Set([
  'sr', 'sra', 'sres', 'srta', 'dr', 'dra', 'lic', 'ing', 'prof', 'arq', 'av', 'avda', 'c', 'cía', 'etc',
  'ej', 'p', 'pp', 'pág', 'págs', 'núm', 'n', 'no', 'vol', 'cap', 'art', 'fig', 'aprox', 'ud', 'uds', 'vd',
  'vds', 'dto', 'depto', 'tel', 'ee.uu', 'a.c', 'd.c', 'p.ej', 'admón', 'gral', 'sto', 'sta', 'ene', 'feb',
  'mar', 'abr', 'jun', 'jul', 'ago', 'sept', 'set', 'oct', 'nov', 'dic', 's.a', 'h', 'km',
])

const STOPWORDS = new Set([
  'a', 'al', 'algo', 'algunas', 'algunos', 'ante', 'antes', 'como', 'con', 'contra', 'cual', 'cuando', 'de',
  'del', 'desde', 'donde', 'durante', 'e', 'el', 'él', 'ella', 'ellas', 'ellos', 'en', 'entre', 'era', 'es',
  'esa', 'esas', 'ese', 'eso', 'esos', 'esta', 'está', 'están', 'estas', 'este', 'esto', 'estos', 'fue',
  'ha', 'había', 'han', 'hasta', 'hay', 'la', 'las', 'le', 'les', 'lo', 'los', 'más', 'me', 'mi', 'mis',
  'mucho', 'muy', 'nada', 'ni', 'no', 'nos', 'nosotros', 'o', 'os', 'otra', 'otro', 'para', 'pero', 'poco',
  'por', 'porque', 'que', 'qué', 'quien', 'se', 'sea', 'ser', 'si', 'sí', 'sin', 'sobre', 'son', 'su', 'sus',
  'también', 'te', 'tiene', 'todo', 'todos', 'tu', 'tus', 'tú', 'un', 'una', 'uno', 'unos', 'unas', 'usted',
  'ustedes', 'y', 'ya', 'yo', 'vosotros', 'muchos', 'muchas', 'cada', 'aquí', 'allí', 'así', 'bien', 'hacer',
  'puede', 'pueden', 'ser', 'estar', 'tener', 'cosa', 'vez', 'ahora', 'siempre', 'nunca', 'solo', 'sólo',
  'mismo', 'misma', 'tan', 'tanto', 'todas', 'toda', 'aunque', 'pues', 'entonces', 'luego', 'después',
])

const ALLOWED_REPETITIONS = new Set(['ja', 'je', 'bla', 'tic', 'chau', 'pum', 'que'])

const PARADIGMS: Paradigm[] = [
  // yo, tú, él/ella/usted, nosotros, vosotros, ellos/ellas/ustedes
  ['soy', 'eres', 'es', 'somos', 'sois', 'son'],
  ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
  ['era', 'eras', 'era', 'éramos', 'erais', 'eran'],
  ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'],
  ['estuve', 'estuviste', 'estuvo', 'estuvimos', 'estuvisteis', 'estuvieron'],
  ['estaba', 'estabas', 'estaba', 'estábamos', 'estabais', 'estaban'],
  ['voy', 'vas', 'va', 'vamos', 'vais', 'van'],
  ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban'],
  ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'],
  ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron'],
  ['tenía', 'tenías', 'tenía', 'teníamos', 'teníais', 'tenían'],
  ['he', 'has', 'ha', 'hemos', 'habéis', 'han'],
  ['había', 'habías', 'había', 'habíamos', 'habíais', 'habían'],
  ['hago', 'haces', 'hace', 'hacemos', 'hacéis', 'hacen'],
  ['hice', 'hiciste', 'hizo', 'hicimos', 'hicisteis', 'hicieron'],
  ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'],
  ['quiero', 'quieres', 'quiere', 'queremos', 'queréis', 'quieren'],
  ['sé', 'sabes', 'sabe', 'sabemos', 'sabéis', 'saben'],
  ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'],
  ['dije', 'dijiste', 'dijo', 'dijimos', 'dijisteis', 'dijeron'],
  ['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen'],
]

/** Formas del voseo rioplatense -> tuteo. */
const VOSEO: Record<string, string> = {
  'sos': 'eres',
  'tenés': 'tienes',
  'podés': 'puedes',
  'querés': 'quieres',
  'sabés': 'sabes',
  'hacés': 'haces',
  'decís': 'dices',
  'venís': 'vienes',
  'vivís': 'vives',
  'hablás': 'hablas',
  'pensás': 'piensas',
  'sentís': 'sientes',
  'conocés': 'conoces',
  'entendés': 'entiendes',
  'necesitás': 'necesitas',
  'estás seguro': 'estás seguro',
  'tomá': 'toma',
  'vení': 'ven',
  'decime': 'dime',
  'mirá': 'mira',
  'escuchá': 'escucha',
  'andá': 've',
  'contame': 'cuéntame',
}

const REDUNDANCIES: Record<string, string> = {
  'subir arriba': 'subir',
  'bajar abajo': 'bajar',
  'salir afuera': 'salir',
  'salir fuera': 'salir',
  'entrar adentro': 'entrar',
  'entrar dentro': 'entrar',
  'lapso de tiempo': 'lapso',
  'volver a repetir': 'repetir',
  'volver a reiterar': 'reiterar',
  'persona humana': 'persona',
  'erario público': 'erario',
  'hemorragia de sangre': 'hemorragia',
  'prever con antelación': 'prever',
  'prever de antemano': 'prever',
  'accidente fortuito': 'accidente',
  'regalo gratis': 'regalo',
  'regalo gratuito': 'regalo',
  'cita previa': 'cita',
  'periodo de tiempo': 'periodo',
  'período de tiempo': 'período',
  'mendrugo de pan': 'mendrugo',
  'utopía inalcanzable': 'utopía',
  'opinión personal': 'opinión',
  'protagonista principal': 'protagonista',
  'base fundamental': 'base',
  'nexo de unión': 'nexo',
  'testigo presencial': 'testigo',
  'completamente lleno': 'lleno',
  'completamente gratis': 'gratis',
  'totalmente gratis': 'gratis',
  'colaborar juntos': 'colaborar',
  'colaborar conjuntamente': 'colaborar',
  'reunirse juntos': 'reunirse',
  'sorpresa inesperada': 'sorpresa',
  'hace años atrás': 'hace años',
  'hace tiempo atrás': 'hace tiempo',
  'hace mucho tiempo atrás': 'hace mucho tiempo',
  'hace días atrás': 'hace días',
  'hace meses atrás': 'hace meses',
  'más mejor': 'mejor',
  'mas mejor': 'mejor',
  'más peor': 'peor',
  'más mayor': 'mayor',
  'más menor': 'menor',
  'requisito indispensable': 'requisito',
  'casualidad imprevista': 'casualidad',
  'divisa extranjera': 'divisa',
  'falso pretexto': 'pretexto',
}

const WORDY: Record<string, string | string[]> = {
  'a nivel de': ['en cuanto a', 'en el ámbito de'],
  'en base a': ['con base en', 'basándose en'],
  'de cara a': ['para', 'ante'],
  'debido al hecho de que': 'porque',
  'debido a que': 'porque',
  'con el objetivo de': 'para',
  'con la finalidad de': 'para',
  'con el fin de': 'para',
  'en el día de hoy': 'hoy',
  'en el momento actual': 'ahora',
  'en la actualidad': 'actualmente',
  'a día de hoy': 'hoy',
  'en relación a': 'en relación con',
  'realizar un análisis': 'analizar',
  'llevar a cabo un análisis': 'analizar',
  'tomar una decisión': 'decidir',
  'dar comienzo': 'comenzar',
  'hacer uso de': 'usar',
  'darse a la fuga': 'huir',
  'es por eso que': 'por eso',
  'es por ello que': 'por ello',
  'a la mayor brevedad posible': 'cuanto antes',
}

const CHAT_ABBREVIATIONS: Record<string, string> = {
  'q': 'que',
  'k': 'que',
  'xq': 'porque',
  'pq': 'porque',
  'porq': 'porque',
  'tb': 'también',
  'tmb': 'también',
  'tbn': 'también',
  'x': 'por',
  'xfa': 'por favor',
  'porfa': 'por favor',
  'pls': 'por favor',
  'msj': 'mensaje',
  'finde': 'fin de semana',
  'bss': 'besos',
  'tqm': 'te quiero mucho',
  'salu2': 'saludos',
  'ntp': 'no te preocupes',
  'dnd': 'dónde',
  'grax': 'gracias',
  'hla': 'hola',
}

const COLLOQUIALISMS: Record<string, string> = {
  'pa': 'para',
  'pa\'': 'para',
  'na': 'nada',
  'vale': 'de acuerdo',
  'guay': 'estupendo',
  'chévere': 'estupendo',
  'bacán': 'estupendo',
  'chido': 'estupendo',
  'genial': 'excelente',
  'un montón de': 'muchos',
  'un montón': 'mucho',
  'tío': 'amigo',
  'pibe': 'chico',
  'curro': 'trabajo',
  'currar': 'trabajar',
  'mola': 'gusta',
  'pasta': 'dinero',
  'lana': 'dinero',
  'plata': 'dinero',
}

const ES_TO_LATAM: Record<string, string> = {
  'ordenador': 'computadora',
  'ordenadores': 'computadoras',
  'móvil': 'celular',
  'móviles': 'celulares',
  'zumo': 'jugo',
  'zumos': 'jugos',
  'patata': 'papa',
  'patatas': 'papas',
  'coche': 'auto',
  'coches': 'autos',
  'conducir': 'manejar',
  'gafas': 'lentes',
  'aparcar': 'estacionar',
  'aparcamiento': 'estacionamiento',
  'billete': 'boleto',
  'billetes': 'boletos',
  'vosotros': 'ustedes',
  'vosotras': 'ustedes',
  'zapatillas deportivas': 'tenis',
  'piso': 'departamento',
  'nevera': 'refrigerador',
  'melocotón': 'durazno',
  'judías verdes': 'ejotes',
  'gilipollas': 'tonto',
}

const LATAM_TO_ES: Record<string, string> = {
  'computadora': 'ordenador',
  'computadoras': 'ordenadores',
  'celular': 'móvil',
  'celulares': 'móviles',
  'jugo': 'zumo',
  'jugos': 'zumos',
  'manejar': 'conducir',
  'estacionar': 'aparcar',
  'estacionamiento': 'aparcamiento',
  'boleto': 'billete',
  'boletos': 'billetes',
  'departamento': 'piso',
  'refrigerador': 'nevera',
  'durazno': 'melocotón',
  'carro': 'coche',
  'carros': 'coches',
  'lentes': 'gafas',
  'computador': 'ordenador',
}

const QUESTION_WORDS: Record<string, string> = {
  que: 'qué', como: 'cómo', donde: 'dónde', cuando: 'cuándo', quien: 'quién', quienes: 'quiénes',
  cual: 'cuál', cuales: 'cuáles', cuanto: 'cuánto', cuanta: 'cuánta', cuantos: 'cuántos', cuantas: 'cuántas',
  adonde: 'adónde',
}

const FEMININE_TONIC_A = ['agua', 'águila', 'alma', 'hambre', 'área', 'arma', 'aula', 'hacha', 'ave', 'ala', 'asma', 'hada', 'habla', 'ancla', 'arca', 'aria', 'acta', 'alga', 'asta', 'haba', 'hampa', 'ánima', 'aspa']

function pluralizeEs(word: string): string[] {
  if (/[aeiouáéó]$/.test(word)) return [`${word}s`]
  if (/[íú]$/.test(word)) return [`${word}es`, `${word}s`]
  if (/z$/.test(word)) return [word.replace(/z$/, 'ces')]
  if (/ión$/.test(word)) return [word.replace(/ión$/, 'iones')]
  if (/[dlrnjy]$/.test(word)) return [`${word}es`]
  return []
}

function singularizeEs(word: string): string[] {
  const out: string[] = []
  if (/ces$/.test(word)) out.push(word.replace(/ces$/, 'z'))
  if (/iones$/.test(word)) out.push(word.replace(/iones$/, 'ión'))
  if (/[dlrnjy]es$/.test(word)) out.push(word.replace(/es$/, ''))
  if (/s$/.test(word)) out.push(word.slice(0, -1))
  return out
}

const rules: Rule[] = [
  ...createCommonRules({
    prefix: 'ES',
    messages,
    dashReplacement: ' — ',
    quotePairs: [['“', '”'], ['«', '»']],
  }),

  // ¿ ¡ — exclusivos del español.
  {
    id: 'ES_OPENING_MARKS',
    category: 'punctuation',
    title: 'Signos de apertura',
    message: 'En español, las preguntas y exclamaciones llevan signo de apertura (¿ ¡).',
    check(ctx) {
      const out: RuleMatch[] = []
      for (const s of ctx.sentences) {
        const last = s.text.replace(/["”’»)\]]+$/, '').slice(-1)
        if (last !== '?' && last !== '!') continue
        const open = last === '?' ? '¿' : '¡'
        // El signo de apertura puede estar en mitad de la oración ("Oye, ¿vienes?").
        if (s.text.includes(open)) continue
        if (inRanges(s.offset, ctx.skip)) continue
        const lead = s.text.match(/^["“«'(]*/)?.[0].length ?? 0
        const first = s.text.slice(lead).match(/^[\p{L}\p{N}]+/u)?.[0]
        if (!first) continue
        out.push({
          offset: s.offset + lead,
          length: first.length,
          replacements: [`${open}${last === '?' && QUESTION_WORDS[first.toLocaleLowerCase()] ? matchCase(first, QUESTION_WORDS[first.toLocaleLowerCase()]!) : first}`],
          message: last === '?'
            ? 'Falta el signo de apertura de interrogación (¿).'
            : 'Falta el signo de apertura de exclamación (¡).',
        })
      }
      return out
    },
  },
  patternRule({
    id: 'ES_INTERROGATIVE_ACCENT',
    category: 'spelling',
    title: 'Tilde diacrítica',
    message: 'Los interrogativos y exclamativos llevan tilde: ¿qué?, ¿cómo?, ¿dónde?',
    pattern: /(?<=[¿¡]\s*)(que|como|donde|cuando|quien|quienes|cual|cuales|cuanto|cuanta|cuantos|cuantas|adonde)(?![\p{L}])/giud,
    replace: m => QUESTION_WORDS[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'ES_PORQUE_QUESTION',
    category: 'grammar',
    title: 'Por qué / porque',
    message: 'En preguntas directas se escribe «por qué» (separado y con tilde).',
    pattern: /(?<=¿\s*)(porque|por que)(?![\p{L}])/giud,
    replace: () => 'por qué',
  }),
  patternRule({
    id: 'ES_POR_QUE_END',
    category: 'grammar',
    title: 'Por qué',
    message: 'Al final de una pregunta se escribe «por qué».',
    pattern: '(porque|por que)(?=\\s*\\?)',
    replace: () => 'por qué',
  }),
  patternRule({
    id: 'ES_HABER_A_VER',
    category: 'grammar',
    title: 'A ver / haber',
    message: '«A ver» (de «ver») expresa expectativa o curiosidad; «haber» es un verbo.',
    pattern: 'haber(?=\\s+(?:si|qué|que|cuándo|cómo|quién|dónde)\\b)',
    replace: (m, ctx) => {
      const prev = previousWord(ctx.text, m.index)
      // "puede haber que..." / "debe haber si..." son raros; "va a haber" sí es correcto.
      if (prev && /^(va|van|vaya|puede|pueden|debe|deben|debería|podría|suele|tiene|tienen|ha|han|a|de|sin|por|para)$/.test(prev)) return null
      return 'a ver'
    },
  }),
  patternRule({
    id: 'ES_A_HA_PARTICIPLE',
    category: 'grammar',
    title: 'A / ha',
    message: 'Delante de un participio va el verbo «haber»: «ha sido», «ha hecho».',
    pattern: '(?<=(?:se|lo|la|le|me|te|nos|les|los|las|él|ella|usted|nunca|ya|no|que|quien|siempre|todavía|aún)\\s+)(a)(?=\\s+(?:sido|estado|tenido|hecho|visto|ido|podido|querido|llegado|venido|vuelto|salido|pasado|dado|puesto|escrito|comido|terminado|empezado|comenzado|logrado)\\b)',
    replace: () => 'ha',
  }),
  patternRule({
    id: 'ES_ECHO_HECHO',
    category: 'grammar',
    title: 'Echo / hecho',
    message: '«Hecho» es el participio de «hacer»; «echo» es del verbo «echar».',
    pattern: '((?:he|ha|has|hemos|han|haber|había|habían|habías|habíamos|habría|habrían|hubiera|hubiese|haya|hayan)\\s+)(echo|echos)(?![\\p{L}])',
    target: 2,
    replace: m => (/s$/i.test(m[2]!) ? 'hechos' : 'hecho'),
  }),
  phraseRule({
    id: 'ES_HAY_AHI_AY',
    category: 'grammar',
    title: 'Hay / ahí / ay',
    message: '«Hay» (haber), «ahí» (lugar) y «¡ay!» (interjección) se confunden con frecuencia.',
    phrases: {
      'por hay': 'por ahí',
      'ay que': 'hay que',
      'hay está': 'ahí está',
      'hay estaba': 'ahí estaba',
      'de hay': 'de ahí',
      'hasta hay': 'hasta ahí',
    },
    messageFor: (f, s) => `Aquí corresponde «${s}», no «${f}».`,
  }),
  patternRule({
    id: 'ES_HABER_IMPERSONAL',
    category: 'grammar',
    title: 'Haber impersonal',
    message: 'Cuando significa «existir», el verbo haber es impersonal y va en singular: «había muchas personas».',
    pattern: '(habían|hubieron|habrán|habrían|hayan|hubieran|hubiesen)(?=\\s+(?:muchos|muchas|varios|varias|algunos|algunas|pocos|pocas|demasiados|demasiadas|tantos|tantas|dos|tres|cuatro|cinco|\\d+|personas|problemas|casos|motivos|razones|dudas|errores|cambios|quejas)\\b)',
    replace: m => ({ habían: 'había', hubieron: 'hubo', habrán: 'habrá', habrían: 'habría', hayan: 'haya', hubieran: 'hubiera', hubiesen: 'hubiese' } as Record<string, string>)[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'ES_DEQUEISMO',
    category: 'grammar',
    title: 'Dequeísmo',
    message: 'Dequeísmo: estos verbos no llevan la preposición «de» antes de «que».',
    pattern: '(pienso|piensas|piensa|pensamos|piensan|pensé|pensó|creo|crees|cree|creemos|creen|creí|creyó|opino|opina|opinan|considero|considera|consideran|dijo|dije|dijeron|digo|dice|parece|parecía|supongo|supone|imagino|imagina|resulta|sucede|ocurre|espero|espera)(\\s+de)(?=\\s+que\\b)',
    target: 2,
    replace: () => '',
    keepCase: false,
  }),
  phraseRule({
    id: 'ES_QUEISMO',
    category: 'grammar',
    title: 'Queísmo',
    message: 'Queísmo: este verbo o expresión exige la preposición «de» antes de «que».',
    phrases: {
      'me alegro que': 'me alegro de que',
      'se alegra que': 'se alegra de que',
      'estoy seguro que': 'estoy seguro de que',
      'estoy segura que': 'estoy segura de que',
      'está seguro que': 'está seguro de que',
      'me acuerdo que': 'me acuerdo de que',
      'te acuerdas que': 'te acuerdas de que',
      'me di cuenta que': 'me di cuenta de que',
      'se dio cuenta que': 'se dio cuenta de que',
      'nos dimos cuenta que': 'nos dimos cuenta de que',
      'darse cuenta que': 'darse cuenta de que',
      'me olvidé que': 'me olvidé de que',
      'a pesar que': 'a pesar de que',
      'después que': 'después de que',
      'en caso que': 'en caso de que',
      'con tal que': 'con tal de que',
      'tengo miedo que': 'tengo miedo de que',
      'me enteré que': 'me enteré de que',
      'se trata que': 'se trata de que',
      'no cabe duda que': 'no cabe duda de que',
    },
    messageFor: (_f, s) => `Se escribe «${s}».`,
  }),
  patternRule({
    id: 'ES_EL_AGUA',
    category: 'grammar',
    title: 'El agua',
    message: 'Ante sustantivos femeninos que empiezan por «a» tónica se usa «el» o «un»: «el agua», «un alma».',
    pattern: `(la|una)(?=\\s+(?:${FEMININE_TONIC_A.join('|')})\\b)`,
    replace: m => (m[1]!.toLocaleLowerCase() === 'la' ? 'el' : 'un'),
  }),
  patternRule({
    id: 'ES_ESTE_AGUA',
    category: 'grammar',
    title: 'Esta agua',
    message: 'Con demostrativos se mantiene el femenino: «esta agua», «esa área».',
    pattern: `(este|ese|aquel)(?=\\s+(?:${FEMININE_TONIC_A.join('|')})\\b)`,
    replace: m => ({ este: 'esta', ese: 'esa', aquel: 'aquella' } as Record<string, string>)[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'ES_MAS_TILDE',
    category: 'spelling',
    title: 'Más / mas',
    message: '«Más» (cantidad, comparación) lleva tilde; «mas» sin tilde equivale a «pero».',
    pattern: '(mas)(?=\\s+(?:de|que|grande|grandes|pequeño|pequeña|importante|importantes|tarde|temprano|bien|mal|o menos|fácil|difícil|rápido|lento|cerca|lejos|alto|bajo|caro|barato|tiempo|dinero|veces)\\b)',
    target: 1,
    replace: () => 'más',
  }),
  patternRule({
    id: 'ES_LE_LES',
    category: 'grammar',
    title: 'Le / les',
    message: 'Cuando el complemento indirecto es plural, el pronombre también debe serlo: «les dije a ellos».',
    pattern: '(le)(?=\\s+[\\p{L}]+\\s+a\\s+(?:ellos|ellas|ustedes|todos|todas|mis padres|los niños|los alumnos|sus hijos)\\b)',
    replace: () => 'les',
  }),
  patternRule({
    id: 'ES_SINO_SI_NO',
    category: 'grammar',
    title: 'Sino / si no',
    message: '«Sino» es una conjunción adversativa («no A, sino B»); «si no» es condicional + negación.',
    pattern: '(?<=no\\s+[\\p{L}]+(?:\\s+[\\p{L}]+)?,?\\s+)(si no)(?=\\s+(?:que|también|el|la|los|las|un|una|en|a|de|por|para)\\b)',
    replace: () => 'sino',
  }),
  agreementRule({
    id: 'ES_SUBJECT_VERB_AGREEMENT',
    category: 'grammar',
    title: 'Concordancia',
    message: 'El verbo debe concordar con el sujeto.',
    pronouns: { yo: 0, tú: 1, él: 2, ella: 2, usted: 2, nosotros: 3, nosotras: 3, vosotros: 4, vosotras: 4, ellos: 5, ellas: 5, ustedes: 5 },
    paradigms: PARADIGMS,
    exceptionsBefore: ['y', 'e', 'o', 'u', 'ni', 'con', 'que', 'de', 'para', 'a', 'por', 'sin', 'entre', 'sobre', 'como', 'según'],
    exceptionsAfter: ['mismo', 'misma', 'mismos', 'mismas', 'solo', 'sola', 'quien', 'quienes'],
    messageFor: (p, f, e) => `Con el sujeto «${p}», el verbo es «${e}», no «${f}».`,
  }),
  pluralAgreementRule({
    id: 'ES_NOUN_AGREEMENT',
    title: 'Concordancia nominal',
    pluralDeterminers: ['los', 'las', 'unos', 'unas', 'estos', 'estas', 'esos', 'esas', 'aquellos', 'aquellas', 'mis', 'tus', 'sus', 'nuestros', 'nuestras', 'vuestros', 'vuestras', 'algunos', 'algunas', 'muchos', 'muchas', 'varios', 'varias', 'pocos', 'pocas', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'otros', 'otras', 'ciertos', 'ciertas', 'ambos', 'ambas'],
    singularDeterminers: ['un', 'una', 'este', 'esta', 'ese', 'esa', 'aquel', 'aquella', 'algún', 'alguna', 'ningún', 'ninguna', 'cada', 'otro', 'otra', 'mi', 'tu', 'nuestro', 'nuestra'],
    exceptions: new Set(['que', 'de', 'del', 'en', 'con', 'sin', 'por', 'para', 'cual', 'cuales', 'demás', 'más', 'menos', 'mismo', 'misma', 'cuatro', 'cinco', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'veinte', 'treinta', 'cien', 'ciento', 'mil', 'millón', 'primer', 'primero', 'primera', 'último', 'última', 'y', 'o', 'tal', 'quien', 'donde', 'hasta', 'entre', 'sobre', 'contra', 'desde', 'ante', 'bajo', 'tras', 'según', 'durante', 'mediante', 'vez', 'propio', 'propia', 'he', 'ha', 'has', 'han', 'son', 'era', 'eran', 'es']),
    pluralize: pluralizeEs,
    singularize: singularizeEs,
    messagePlural: (d, w, s) => `El determinante «${d}» está en plural; la palabra «${w}» debería concordar: «${s}».`,
    messageSingular: (d, w, s) => `El determinante «${d}» está en singular; la palabra «${w}» debería concordar: «${s}».`,
  }),

  phraseRule({
    id: 'ES_REDUNDANCY',
    category: 'style',
    title: 'Redundancia',
    message: 'Expresión redundante.',
    supplemental: true,
    phrases: REDUNDANCIES,
    messageFor: (f, s) => `«${f}» es redundante. Basta con «${s}».`,
  }),
  phraseRule({
    id: 'ES_WORDY',
    category: 'style',
    title: 'Claridad',
    message: 'Expresión poco precisa o recargada.',
    supplemental: true,
    phrases: WORDY,
    messageFor: (f, s) => (/nivel/i.test(f)
      ? '«A nivel de» solo es adecuado cuando hay niveles reales. Prefiera «en cuanto a» o «en el ámbito de».'
      : /base a/i.test(f)
        ? 'La RAE recomienda «con base en» o «basándose en» en lugar de «en base a».'
        : `Para un texto más directo, prefiera «${s}» a «${f}».`),
  }),
  patternRule({
    id: 'ES_SOLO_TILDE',
    category: 'style',
    title: 'Tilde en «solo»',
    message: 'Desde 2010, la RAE recomienda escribir «solo» y los demostrativos (este, ese, aquel) sin tilde, incluso cuando hay ambigüedad.',
    supplemental: true,
    strictOnly: true,
    pattern: 'sólo|éste|ésta|éstos|éstas|ése|ésa|ésos|ésas|aquél|aquélla|aquéllos|aquéllas',
    replace: m => m[0].normalize('NFD').replace(/́/g, '').normalize('NFC'),
  }),
  phraseRule({
    id: 'ES_CHAT_ABBREVIATION',
    category: 'style',
    title: 'Lenguaje informal',
    message: 'Abreviatura propia de mensajería.',
    supplemental: true,
    registers: ['formal', 'neutral'],
    phrases: CHAT_ABBREVIATIONS,
    messageFor: (f, s) => `«${f}» es una abreviatura de mensajería. En un texto cuidado, escriba «${s}».`,
  }),
  phraseRule({
    id: 'ES_COLLOQUIALISM',
    category: 'style',
    title: 'Lenguaje informal',
    message: 'Palabra o expresión coloquial.',
    supplemental: true,
    registers: ['formal'],
    phrases: COLLOQUIALISMS,
    messageFor: (f, s) => `«${f}» es coloquial. En un texto formal, prefiera «${s}».`,
  }),
  phraseRule({
    id: 'ES_LATAM_LEXICON',
    category: 'style',
    title: 'Variante regional',
    message: 'Término propio del español de España.',
    supplemental: true,
    variants: ['es-419', 'es-AR'],
    phrases: ES_TO_LATAM,
    messageFor: (f, s) => `«${f}» es más usual en España. En Latinoamérica es más común «${s}».`,
  }),
  phraseRule({
    id: 'ES_SPAIN_LEXICON',
    category: 'style',
    title: 'Variante regional',
    message: 'Término propio del español de América.',
    supplemental: true,
    variants: ['es-ES'],
    phrases: LATAM_TO_ES,
    messageFor: (f, s) => `«${f}» es más usual en América. En España es más común «${s}».`,
  }),
  phraseRule({
    id: 'ES_VOSEO',
    category: 'style',
    title: 'Voseo',
    message: 'Forma del voseo.',
    supplemental: true,
    variants: ['es-ES', 'es-419'],
    phrases: Object.fromEntries(Object.entries(VOSEO).filter(([k, v]) => k !== v)),
    messageFor: (f, s) => `«${f}» es una forma del voseo (Río de la Plata y Centroamérica). Con tuteo, se diría «${s}». Si escribe en español rioplatense, elija la variante «Español (Rioplatense)».`,
  }),
]

export const spanish: LanguageDefinition = {
  code: 'es',
  nativeName: 'Español',
  label: 'Espanhol',
  variants: [
    { code: 'es-ES', language: 'es', nativeName: 'Español (España)', label: 'Espanhol (Espanha)', short: 'ES', languageTool: 'es-ES', dictionary: 'es' },
    { code: 'es-419', language: 'es', nativeName: 'Español (Latinoamérica)', label: 'Espanhol (América Latina)', short: 'LA', languageTool: 'es', dictionary: 'es' },
    { code: 'es-AR', language: 'es', nativeName: 'Español (Rioplatense)', label: 'Espanhol (Rio da Prata)', short: 'AR', languageTool: 'es-AR', dictionary: 'es-AR' },
  ],
  abbreviations: ABBREVIATIONS,
  stopwords: STOPWORDS,
  allowedRepetitions: ALLOWED_REPETITIONS,
  longSentenceWords: 35,
  messages,
  rules,
  syllables: romanceSyllables,
  readability: s => ({ score: szigrisztPazos(s), formula: 'Perspicuidad de Szigriszt-Pazos (INFLESZ)' }),
}

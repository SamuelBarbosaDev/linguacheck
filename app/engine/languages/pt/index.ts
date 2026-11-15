/**
 * Português (Brasil e Portugal).
 *
 * As regras cobrem problemas frequentes que podem ser detectados com boa
 * precisão sem um analisador sintático completo: crase, homófonos, haver e
 * fazer impessoais, concordância verbal com pronomes, concordância nominal
 * (confirmada pelo dicionário), regência, colocações redundantes,
 * gerundismo e diferenças de vocabulário entre PT-BR e PT-PT.
 */
import { agreementRule, nextWord, patternRule, phraseRule, previousWord } from '../../rules/helpers'
import { createCommonRules, pluralAgreementRule } from '../../rules/common'
import type { CommonMessages, LanguageDefinition, Rule } from '../../rules/types'
import { fleschPortuguese, romanceSyllables } from '../../text/readability'
import { alternation } from '../../text/utils'
import {
  ABBREVIATIONS,
  ALLOWED_REPETITIONS,
  CHAT_ABBREVIATIONS,
  COLLOQUIALISMS,
  PARADIGMS,
  PLURAL_DETERMINERS,
  PLURAL_EXCEPTIONS,
  PT_BR_TO_PT,
  PT_PT_TO_BR,
  REDUNDANCIES,
  SINGULAR_DETERMINERS,
  STOPWORDS,
  WORDY,
  pluralizePt,
  singularizePt,
} from './lexicon'

const messages: CommonMessages = {
  categoryTitles: {
    spelling: 'Ortografia',
    grammar: 'Gramática',
    punctuation: 'Pontuação',
    style: 'Estilo',
  },
  spelling: {
    title: 'Possível erro ortográfico',
    message: w => `A palavra “${w}” não foi encontrada no dicionário.`,
  },
  doubleSpace: 'Há mais de um espaço entre as palavras.',
  spaceBeforePunctuation: 'Não se usa espaço antes deste sinal de pontuação.',
  missingSpaceAfter: 'Falta um espaço depois do sinal de pontuação.',
  repeatedPunctuation: 'Sinal de pontuação repetido.',
  exaggeratedPunctuation: 'Pontuação repetida soa informal. Use um único sinal.',
  wordRepetition: w => (w ? `A palavra “${w}” está repetida.` : 'Palavra repetida.'),
  sentenceCapital: 'A frase deve começar com letra maiúscula.',
  unbalancedParenthesis: 'Parêntese ou colchete sem o par correspondente.',
  unbalancedQuotes: 'Aspas sem o par correspondente.',
  longSentence: n => `Esta frase tem ${n} palavras. Frases longas dificultam a leitura; considere dividi-la.`,
  repeatedWordNearby: w => `A palavra “${w}” foi usada há pouco. Considere um sinônimo para evitar repetição.`,
  missingFinalPunctuation: 'O parágrafo termina sem pontuação final.',
  spaceInsideBrackets: 'Não se usa espaço logo após abrir nem antes de fechar parênteses.',
  dash: 'Para intercalar ou destacar trechos, use o travessão (—) em vez do hífen.',
  titles: {
    whitespace: 'Espaçamento',
    punctuation: 'Pontuação',
    repetition: 'Repetição',
    capitalization: 'Maiúsculas',
    brackets: 'Parênteses e aspas',
    longSentence: 'Frase longa',
    style: 'Estilo',
  },
}

const NUMBERS = 'dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|vinte|trinta|cem|mil|muitos|muitas|alguns|algumas|vários|várias|poucos|poucas|\\d+'
const TIME_UNITS = 'anos|meses|dias|semanas|horas|minutos|segundos|décadas|séculos|ano|mês|dia|semana|hora|minuto'

const rules: Rule[] = [
  ...createCommonRules({
    prefix: 'PT',
    messages,
    dashReplacement: ' — ',
    quotePairs: [['“', '”'], ['«', '»']],
  }),

  // ───────────────────────────── Crase ─────────────────────────────
  patternRule({
    id: 'PT_CRASE_BEFORE_MASC',
    category: 'grammar',
    title: 'Crase',
    message: 'Não ocorre crase antes de palavras masculinas, verbos ou expressões como “a partir de”, “a pé” e “a prazo”.',
    pattern: 'à(?=\\s+(?:partir|pé|cavalo|prazo|bordo|lápis|caneta azul|óleo|vapor|gás))',
    replace: () => 'a',
  }),
  patternRule({
    id: 'PT_CRASE_BEFORE_PRONOUN',
    category: 'grammar',
    title: 'Crase',
    message: 'Não se usa crase antes de pronomes pessoais, de tratamento (exceto senhora/senhorita) e indefinidos.',
    pattern: 'à(?=\\s+(?:ele|eles|ela|elas|você|vocês|mim|ti|nós|vós|alguém|ninguém|todos|todas|tudo|cada|qualquer|esta|essa|este|esse|isso|isto|vossa|sua excelência))',
    replace: () => 'a',
  }),
  patternRule({
    id: 'PT_CRASE_BEFORE_INFINITIVE',
    category: 'grammar',
    title: 'Crase',
    message: 'Não ocorre crase antes de verbos no infinitivo.',
    pattern: '((?:começ|volt|pass|continu|ensin|aprend|dispost|decidid|obrigad)[\\p{L}]*)\\s+(à)\\s+([\\p{L}]+(?:ar|er|ir))',
    target: 2,
    replace: () => 'a',
  }),
  patternRule({
    id: 'PT_AS_VEZES',
    category: 'grammar',
    title: 'Crase',
    message: 'Na locução adverbial “às vezes” (= de vez em quando), usa-se crase.',
    pattern: '(as)\\s+vezes(?!\\s+(?:que|em que|necessárias|seguidas))',
    target: 1,
    replace: (m, ctx) => {
      const prev = previousWord(ctx.text, m.index)
      if (prev && /^(todas|muitas|poucas|várias|algumas|das|nas|pelas|quantas|duas|três|quatro|cinco|tantas|diversas|as|mil|inúmeras|certas)$/.test(prev)) return null
      return 'às'
    },
  }),
  patternRule({
    id: 'PT_CRASE_HOURS',
    category: 'grammar',
    title: 'Crase',
    message: 'Antes de horas determinadas, usa-se crase: “às 10h”.',
    pattern: '(as)(?=\\s+\\d{1,2}(?:h\\b|:\\d{2}|\\s+horas))',
    target: 1,
    replace: (m, ctx) => {
      const prev = previousWord(ctx.text, m.index)
      if (prev && /^(entre|desde|até|após|para|e|todas)$/.test(prev)) return null
      return 'às'
    },
  }),
  phraseRule({
    id: 'PT_CRASE_LOCUTIONS',
    category: 'grammar',
    title: 'Crase',
    message: 'Locuções adverbiais femininas levam crase.',
    phrases: {
      'a medida que': 'à medida que',
      'a medida em que': 'à medida que',
      'a toa': 'à toa',
      'as pressas': 'às pressas',
      'as escondidas': 'às escondidas',
      'as claras': 'às claras',
      'a beça': 'à beça',
      'a custa de': 'à custa de',
      'fique a vontade': 'fique à vontade',
      'fiquem a vontade': 'fiquem à vontade',
      'sinta-se a vontade': 'sinta-se à vontade',
      'sintam-se a vontade': 'sintam-se à vontade',
      'estou a disposição': 'estou à disposição',
      'estamos a disposição': 'estamos à disposição',
      'fico a disposição': 'fico à disposição',
      'ficamos a disposição': 'ficamos à disposição',
      'seguimos a disposição': 'seguimos à disposição',
      'a direita': 'à direita',
      'a esquerda': 'à esquerda',
    },
    messageFor: (_f, s) => `Nesta locução, usa-se crase: “${s}”.`,
  }),

  // ──────────────────────── Homófonos e parônimos ────────────────────────
  patternRule({
    id: 'PT_MAS_MAIS',
    category: 'grammar',
    title: 'Mas × mais',
    message: '“Mas” indica oposição (= porém); “mais” indica quantidade ou intensidade.',
    pattern: '(?:(?<=,\\s*)|(?<=^|[.!?]\\s+))(mais)(?=,?\\s+(?:eu|ele|ela|eles|elas|você|vocês|nós|não|também|isso|quando|se|o|a|os|as|agora|depois|ainda|mesmo|sim|infelizmente|felizmente|enfim))',
    target: 1,
    replace: () => 'mas',
  }),
  patternRule({
    id: 'PT_MAU_MAL_ADV',
    category: 'grammar',
    title: 'Mal × mau',
    message: '“Mal” é advérbio (oposto de “bem”); “mau” é adjetivo (oposto de “bom”).',
    pattern: '((?:está|estava|estou|estão|estavam|foi|foram|esteve|passei|passou|passando|dormi|dormiu|dormimos|me sinto|se sente|muito|tão|bem ou)\\s+)(mau)(?![\\p{L}-])',
    target: 2,
    replace: (m) => (/bem ou/i.test(m[1]!) ? null : 'mal'),
  }),
  patternRule({
    id: 'PT_MAL_MAU_ADJ',
    category: 'grammar',
    title: 'Mal × mau',
    message: '“Mau” é adjetivo (oposto de “bom”); “mal” é advérbio ou substantivo.',
    pattern: '(mal)(?=\\s+(?:humor|hábito|hábitos|exemplo|caráter|tempo|negócio|gosto|cheiro|jeito|aluno|motorista|funcionário|profissional|sinal|sujeito|menino|homem|elemento|uso|resultado|desempenho)(?![\\p{L}-]))',
    target: 1,
    replace: () => 'mau',
  }),
  patternRule({
    id: 'PT_HA_TIME',
    category: 'grammar',
    title: 'Há × a',
    message: 'Para tempo decorrido, use o verbo haver: “há dois anos” (= faz dois anos). “A” indica tempo futuro ou distância.',
    pattern: `(a)(?=\\s+(?:muito tempo|pouco tempo|${NUMBERS})\\s+(?:${TIME_UNITS})\\s+(?:atrás|que)\\b)`,
    target: 1,
    replace: () => 'há',
  }),
  patternRule({
    id: 'PT_HA_TIME_PAST',
    category: 'grammar',
    title: 'Há × a',
    message: 'Para tempo decorrido, use o verbo haver: “há dois anos” (= faz dois anos).',
    pattern: `((?:moro|trabalho|estudo|conheço|morava|trabalhava|estudava|conhecia|aconteceu|terminou|começou|morreu|nasceu|saiu|chegou)\\s+(?:aqui\\s+|lá\\s+|ali\\s+)?)(a)(?=\\s+(?:muito tempo|pouco tempo|${NUMBERS})\\s+(?:${TIME_UNITS})\\b)`,
    target: 2,
    replace: () => 'há',
  }),
  patternRule({
    id: 'PT_PORQUE_QUESTION',
    category: 'grammar',
    title: 'Por que × porque',
    message: 'Em perguntas, no início da frase, escreve-se “por que” (separado e sem acento).',
    variants: ['pt-BR'],
    pattern: '(?<=^|[.!?]\\s+|\\n)(porque)(?=[^.!?\\n]*\\?)',
    target: 1,
    replace: () => 'por que',
  }),
  patternRule({
    id: 'PT_POR_QUE_END',
    category: 'grammar',
    title: 'Por quê',
    message: 'No fim da frase, antes de pontuação, usa-se “por quê” (com acento).',
    pattern: '(por que|porque)(?=\\s*\\?)',
    target: 1,
    replace: () => 'por quê',
  }),
  patternRule({
    id: 'PT_AFIM_DE',
    category: 'grammar',
    title: 'A fim de',
    message: '“A fim de” (= para) escreve-se separado. “Afim” significa “semelhante, com afinidade”.',
    pattern: 'afim\\s+de(?=\\s)',
    replace: () => 'a fim de',
  }),
  patternRule({
    id: 'PT_ACERCA_CERCA',
    category: 'grammar',
    title: 'Acerca de × cerca de',
    message: '“Acerca de” significa “sobre, a respeito de”. Para quantidade aproximada, use “cerca de” (ou “há cerca de”, para tempo).',
    pattern: `acerca\\s+de(?=\\s+(?:${NUMBERS}))`,
    replace: () => ['cerca de', 'há cerca de'],
  }),
  patternRule({
    id: 'PT_AGENTE_A_GENTE',
    category: 'grammar',
    title: 'A gente × agente',
    message: '“A gente” (= nós) escreve-se separado. “Agente” é quem age ou exerce uma função.',
    pattern: '(?<!o\\s|um\\s|do\\s|ao\\s|pelo\\s|este\\s|esse\\s|nosso\\s)agente(?=\\s+(?:vai|foi|tem|pode|precisa|está|estava|fez|gosta|vê|sabe|quer|acha|faz|já|não|sempre|nunca|também|ainda|se|vive|fica|ficou)\\b)',
    replace: () => 'a gente',
  }),
  patternRule({
    id: 'PT_MIM_INFINITIVE',
    category: 'grammar',
    title: 'Para mim × para eu',
    message: 'Antes de verbo no infinitivo, quando o pronome é sujeito, usa-se “eu”: “para eu fazer”.',
    pattern: '(para|pra)\\s+(mim)(?=\\s+[\\p{L}]+(?:ar|er|ir|or)(?![\\p{L}]))',
    target: 2,
    replace: (m, ctx) => {
      const before = ctx.text.slice(Math.max(0, m.index - 40), m.index).toLocaleLowerCase()
      // "É difícil para mim entender" — "para mim" é complemento do adjetivo.
      if (/(fácil|difícil|bom|boa|ruim|importante|impossível|possível|necessário|melhor|pior|chato|complicado|ótimo|essencial|fundamental|agradável|prazer|normal|estranho|natural|comum|raro|honra|interessante)\s*,?\s*$/.test(before)) return null
      return 'eu'
    },
  }),
  patternRule({
    id: 'PT_ENTRE_EU',
    category: 'grammar',
    title: 'Entre mim e você',
    message: 'Depois de preposição, usa-se o pronome oblíquo: “entre mim e você”.',
    pattern: '(entre)\\s+(eu)(?=\\s+e\\s)',
    target: 2,
    replace: () => 'mim',
  }),
  patternRule({
    id: 'PT_PERCA_PERDA',
    category: 'grammar',
    title: 'Perda × perca',
    message: '“Perda” é substantivo (o ato de perder); “perca” é forma do verbo perder.',
    pattern: '((?:a|uma|da|na|pela|grande|enorme|sua|esta|essa)\\s+)(perca)(?=\\s+(?:de|do|da|dos|das|total|parcial|financeira|irreparável)\\b)',
    target: 2,
    replace: () => 'perda',
  }),
  patternRule({
    id: 'PT_MEIO_ADV',
    category: 'grammar',
    title: 'Meio (advérbio)',
    message: 'Com o sentido de “um pouco”, “meio” é advérbio e não varia: “meio cansada”.',
    pattern: '(meia)(?=\\s+(?:cansada|triste|preocupada|nervosa|confusa|chateada|assustada|perdida|tonta|doente|cheia|vazia|aberta|fechada|estranha|difícil|esquisita|sem graça|desanimada|apressada|irritada|ansiosa|perdidas|cansadas)\\b)',
    target: 1,
    replace: () => 'meio',
  }),
  patternRule({
    id: 'PT_MENAS',
    category: 'grammar',
    title: 'Menos',
    message: '“Menos” é invariável; a forma “menas” não existe na norma padrão.',
    pattern: 'menas',
    replace: () => 'menos',
  }),
  patternRule({
    id: 'PT_MAIS_BOM',
    category: 'grammar',
    title: 'Comparativo irregular',
    message: 'Use o comparativo sintético: “melhor”, “pior”, “maior”.',
    pattern: 'mais\\s+(bom|boa|bons|boas|mau|má|grande|grandes)(?=\\s+(?:do que|que)\\b)',
    replace: m => ({ bom: 'melhor', boa: 'melhor', bons: 'melhores', boas: 'melhores', mau: 'pior', má: 'pior', grande: 'maior', grandes: 'maiores' } as Record<string, string>)[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'PT_MAIS_PEQUENO',
    category: 'grammar',
    title: 'Comparativo irregular',
    message: 'No português do Brasil, prefere-se “menor” a “mais pequeno”.',
    variants: ['pt-BR'],
    pattern: 'mais\\s+(pequeno|pequena|pequenos|pequenas)',
    replace: m => (/s$/.test(m[1]!) ? 'menores' : 'menor'),
  }),
  patternRule({
    id: 'PT_AONDE_ONDE',
    category: 'grammar',
    title: 'Onde × aonde',
    message: '“Aonde” indica movimento (= a que lugar); com verbos estáticos, use “onde”.',
    pattern: 'aonde(?=\\s+(?:está|estão|estou|estava|fica|ficam|mora|moram|moro|mora|estamos|se encontra|fica o|fica a)\\b)',
    replace: () => 'onde',
  }),

  // ─────────────── Haver e fazer impessoais ───────────────
  patternRule({
    id: 'PT_HAVER_IMPESSOAL',
    category: 'grammar',
    title: 'Haver impessoal',
    message: 'Com o sentido de “existir” ou “acontecer”, o verbo haver é impessoal e fica no singular.',
    pattern: '(haviam|houveram|haverão|haveriam|hajam|houvessem)(?=\\s+(?:muitas|muitos|várias|vários|algumas|alguns|poucas|poucos|diversas|diversos|inúmeras|inúmeros|tantas|tantos|dois|duas|três|\\d+|pessoas|problemas|casos|motivos|razões|dúvidas|erros|mudanças|reclamações)\\b)',
    replace: m => ({ haviam: 'havia', houveram: 'houve', haverão: 'haverá', haveriam: 'haveria', hajam: 'haja', houvessem: 'houvesse' } as Record<string, string>)[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'PT_HAVER_AUX_IMPESSOAL',
    category: 'grammar',
    title: 'Haver impessoal',
    message: 'Quando acompanha o verbo haver impessoal, o auxiliar também fica no singular: “deve haver problemas”.',
    pattern: '(devem|podem|deveriam|poderiam|costumam|vão|iam|começaram a)(?=\\s+haver\\b)',
    replace: m => ({ devem: 'deve', podem: 'pode', deveriam: 'deveria', poderiam: 'poderia', costumam: 'costuma', vão: 'vai', iam: 'ia', 'começaram a': 'começou a' } as Record<string, string>)[m[1]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'PT_FAZER_IMPESSOAL',
    category: 'grammar',
    title: 'Fazer impessoal',
    message: 'Indicando tempo decorrido, o verbo fazer é impessoal e fica no singular: “faz dois anos”.',
    pattern: `(fazem|faziam|fizeram|farão|vão fazer|devem fazer)(?=\\s+(?:${NUMBERS}|uns|umas)\\s+(?:${TIME_UNITS})\\b)`,
    replace: m => ({ fazem: 'faz', faziam: 'fazia', fizeram: 'fez', farão: 'fará', 'vão fazer': 'vai fazer', 'devem fazer': 'deve fazer' } as Record<string, string>)[m[1]!.toLocaleLowerCase().replace(/\s+/g, ' ')]!,
  }),
  patternRule({
    id: 'PT_PASSIVA_SINTETICA',
    category: 'grammar',
    title: 'Concordância (voz passiva)',
    message: 'Na voz passiva sintética, o verbo concorda com o sujeito: “Vendem-se casas”.',
    pattern: '(alug|vend|compr|consert|troc|procur|reform|faz|lav|pint|ofere|precis)(a|e)-se(?=\\s+(?:os\\s+|as\\s+)?[\\p{L}]+s(?![\\p{L}]))',
    replace: (m, ctx) => {
      if (/^precis/i.test(m[1]!)) return null // "precisa-se de"
      const after = ctx.text.slice(m.index + m[0].length).match(/^\s+(\S+)/)?.[1]?.toLocaleLowerCase()
      if (after === 'de' || after === 'mais' || after === 'menos') return null
      return `${m[1]}${m[2]}m-se`
    },
  }),

  // ─────────────── Concordância verbal com pronomes ───────────────
  agreementRule({
    id: 'PT_SUBJECT_VERB_AGREEMENT',
    category: 'grammar',
    title: 'Concordância verbal',
    message: 'O verbo deve concordar com o sujeito.',
    pronouns: { eu: 0, ele: 2, ela: 2, você: 2, nós: 3, vós: 4, eles: 5, elas: 5, vocês: 5 },
    paradigms: PARADIGMS,
    exceptionsAfter: ['que', 'mesmo', 'mesma', 'próprio', 'própria', 'próprios', 'próprias', 'todos', 'todas', 'só', 'também', 'quem'],
    exceptionsBefore: ['e', 'ou', 'nem', 'com', 'como', 'que', 'de', 'para', 'a', 'por', 'sem', 'entre', 'sobre', 'contra', 'quanto', 'dele', 'dela', 'até', 'ver', 'vi', 'viu'],
    messageFor: (p, f, e) => (e ? `Com o sujeito “${p}”, o verbo fica “${e}”, e não “${f}”.` : `A forma “${f}” não concorda com o sujeito “${p}”.`),
  }),
  agreementRule({
    id: 'PT_SUBJECT_VERB_COLLOQUIAL',
    category: 'grammar',
    title: 'Concordância verbal',
    message: 'Concordância própria da linguagem coloquial.',
    registers: ['formal', 'neutral'],
    pronouns: { 'tu': 1, 'a gente': 2 },
    paradigms: PARADIGMS,
    exceptionsAfter: ['que'],
    exceptionsBefore: ['e', 'ou', 'nem', 'com', 'que', 'de', 'para', 'entre', 'sobre', 'contra', 'que'],
    messageFor: (p, f, e) => (p.toLocaleLowerCase().includes('gente')
      ? `“A gente” leva o verbo na 3ª pessoa do singular: “a gente ${e}”, e não “${f}”.`
      : `Na norma padrão, “tu” leva o verbo na 2ª pessoa: “tu ${e}”. A forma “tu ${f}” é coloquial.`),
  }),

  // ─────────────── Concordância nominal ───────────────
  pluralAgreementRule({
    id: 'PT_NOUN_AGREEMENT',
    title: 'Concordância nominal',
    pluralDeterminers: PLURAL_DETERMINERS,
    singularDeterminers: SINGULAR_DETERMINERS,
    exceptions: PLURAL_EXCEPTIONS,
    pluralize: pluralizePt,
    singularize: singularizePt,
    messagePlural: (d, w, s) => `O determinante “${d}” está no plural; a palavra “${w}” deveria concordar: “${s}”.`,
    messageSingular: (d, w, s) => `O determinante “${d}” está no singular; a palavra “${w}” deveria concordar: “${s}”.`,
  }),

  // "os/as" também são pronomes ("eu os vi"); só os tratamos como artigo
  // no início da frase ou depois de preposição.
  pluralAgreementRule({
    id: 'PT_NOUN_AGREEMENT_ARTICLE',
    title: 'Concordância nominal',
    pluralDeterminers: ['os', 'as'],
    exceptions: PLURAL_EXCEPTIONS,
    pluralize: pluralizePt,
    singularize: singularizePt,
    accept: (ctx, offset) => {
      const before = ctx.text.slice(Math.max(0, offset - 30), offset)
      if (/(^|[.!?:;]\s*|\n\s*)$/.test(before)) return true
      return /(?:^|[^\p{L}])(?:de|em|para|por|com|sem|sobre|entre|contra|até|após|todos|todas|e|ou)\s+$/iu.test(before)
    },
    messagePlural: (d, w, s) => `O artigo “${d}” está no plural; a palavra “${w}” deveria concordar: “${s}”.`,
    messageSingular: () => '',
  }),

  // ─────────────── Regência ───────────────
  patternRule({
    id: 'PT_REGENCIA_ASSISTIR',
    category: 'grammar',
    title: 'Regência verbal',
    message: 'No sentido de “ver”, o verbo assistir pede a preposição “a”: “assistir ao filme”.',
    registers: ['formal', 'neutral'],
    pattern: '(assisti|assistiu|assistimos|assistiram|assistir|assisto|assiste|assistem|assistindo|assistia|assistiam|assistirei|assistiremos|assistirá)\\s+(o|a|os|as)(?=\\s+(?:jogo|jogos|filme|filmes|show|shows|programa|programas|novela|novelas|série|séries|aula|aulas|vídeo|vídeos|partida|partidas|espetáculo|peça|final|apresentação|palestra|palestras|luta|corrida|missa|cerimônia|desfile|documentário)\\b)',
    target: 2,
    replace: m => ({ o: 'ao', a: 'à', os: 'aos', as: 'às' } as Record<string, string>)[m[2]!.toLocaleLowerCase()]!,
  }),
  patternRule({
    id: 'PT_REGENCIA_CHEGAR',
    category: 'grammar',
    title: 'Regência verbal',
    message: 'Na norma padrão, verbos de movimento (chegar, ir) pedem a preposição “a”: “chegar ao trabalho”.',
    registers: ['formal'],
    pattern: '(cheguei|chegou|chegamos|chegaram|chegar|chego|chega|chegam|chegando|chegue|cheguem)\\s+(em|no|na|nos|nas)(?=\\s)',
    target: 2,
    replace: (m, ctx) => {
      const next = nextWord(ctx.text, m.index + m[0].length)
      // "chegar em casa" é aceito; datas/horas ("chegou em 2020", "em março") também.
      if (m[2]!.toLocaleLowerCase() === 'em' && (!next || /^(casa|tempo|cima|segundo|primeiro|último|breve|\d+|janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/.test(next))) return null
      return ({ em: 'a', no: 'ao', na: 'à', nos: 'aos', nas: 'às' } as Record<string, string>)[m[2]!.toLocaleLowerCase()]!
    },
  }),
  patternRule({
    id: 'PT_PREFERIR_MAIS',
    category: 'grammar',
    title: 'Regência verbal',
    message: '“Preferir” já indica escolha; não se usa “mais” nem “do que”: “prefiro isto a aquilo”.',
    pattern: '(prefiro|prefere|preferimos|preferem|preferia|preferi|preferiu|preferir)\\s+mais(?=\\s)',
    replace: m => m[1]!,
  }),
  phraseRule({
    id: 'PT_REGENCIA_DIVERSOS',
    category: 'grammar',
    title: 'Regência',
    message: 'Regência recomendada pela norma padrão.',
    registers: ['formal'],
    phrases: {
      'implica em': 'implica',
      'implicam em': 'implicam',
      'implicar em': 'implicar',
      'implicou em': 'implicou',
      'namorar com': 'namorar',
      'namora com': 'namora',
      'obedecer o': 'obedecer ao',
      'obedecer a lei': 'obedecer à lei',
      'desobedecer o': 'desobedecer ao',
      'visar o': 'visar ao',
      'aspirar o cargo': 'aspirar ao cargo',
      'esquecer de': ['esquecer-se de', 'esquecer'],
      'lembrar de': ['lembrar-se de', 'lembrar'],
      'eu lembro de': ['eu me lembro de', 'eu lembro'],
      'eu esqueci de': ['eu me esqueci de', 'eu esqueci'],
      'ao invés de': 'em vez de',
    },
    messageFor: (f, s) => (/invés/i.test(f)
      ? '“Ao invés de” significa “ao contrário de”. Para indicar substituição, use “em vez de”.'
      : `Na norma padrão, prefira “${s}” a “${f}”.`),
  }),

  // ─────────────── Variantes regionais ───────────────
  phraseRule({
    id: 'PT_BR_LEXICON',
    category: 'style',
    title: 'Variante regional',
    message: 'Termo mais comum no português europeu.',
    supplemental: true,
    variants: ['pt-BR'],
    phrases: PT_PT_TO_BR,
    messageFor: (f, s) => `“${f}” é mais usado em Portugal. No Brasil, o comum é “${s}”.`,
  }),
  phraseRule({
    id: 'PT_PT_LEXICON',
    category: 'style',
    title: 'Variante regional',
    message: 'Termo mais comum no português do Brasil.',
    supplemental: true,
    variants: ['pt-PT'],
    phrases: PT_BR_TO_PT,
    messageFor: (f, s) => `“${f}” é mais usado no Brasil. Em Portugal, o comum é “${s}”.`,
  }),
  patternRule({
    id: 'PT_BR_A_INFINITIVE',
    category: 'style',
    title: 'Variante regional',
    message: 'A construção “estar a + infinitivo” é típica de Portugal. No Brasil, usa-se o gerúndio: “estou fazendo”.',
    supplemental: true,
    variants: ['pt-BR'],
    pattern: '(estou|estás|está|estamos|estão|estava|estavas|estávamos|estavam|estive|esteve|ficou|fiquei|continua|continuo|continuam)\\s+a\\s+([\\p{L}]+?)(ar|er|ir|ôr|or)(?![\\p{L}])',
    replace: (m) => {
      const ending = { ar: 'ando', er: 'endo', ir: 'indo', or: 'ondo', ôr: 'ondo' }[m[3]!.toLocaleLowerCase() as 'ar']
      return `${m[1]} ${m[2]}${ending}`
    },
  }),
  patternRule({
    id: 'PT_PT_GERUND',
    category: 'style',
    title: 'Variante regional',
    message: 'Em Portugal, para ações em curso, prefere-se “estar a + infinitivo”: “estou a fazer”.',
    supplemental: true,
    variants: ['pt-PT'],
    pattern: '(estou|estás|está|estamos|estão|estava|estavas|estávamos|estavam)\\s+([\\p{L}]+?)(ando|endo|indo)(?![\\p{L}])',
    replace: (m) => {
      const ending = { ando: 'ar', endo: 'er', indo: 'ir' }[m[3]!.toLocaleLowerCase() as 'ando']
      return `${m[1]} a ${m[2]}${ending}`
    },
  }),

  // ─────────────── Estilo ───────────────
  patternRule({
    id: 'PT_GERUNDISMO',
    category: 'style',
    title: 'Gerundismo',
    message: 'O “gerundismo” (vou estar enviando) é considerado vício de linguagem. Prefira “vou enviar” ou “enviarei”.',
    supplemental: true,
    pattern: '(vou|vai|vamos|vão|vais|irei|irá|iremos|irão|posso|pode|podemos|podem|devo|deve|devemos|devem)\\s+estar\\s+([\\p{L}]+?)(ando|endo|indo)(?![\\p{L}])',
    replace: (m) => {
      const ending = { ando: 'ar', endo: 'er', indo: 'ir' }[m[3]!.toLocaleLowerCase() as 'ando']
      return `${m[1]} ${m[2]}${ending}`
    },
  }),
  phraseRule({
    id: 'PT_REDUNDANCY',
    category: 'style',
    title: 'Redundância',
    message: 'Expressão redundante (pleonasmo vicioso).',
    supplemental: true,
    phrases: REDUNDANCIES,
    messageFor: (f, s) => `“${f}” é redundante. Basta dizer “${s}”.`,
  }),
  phraseRule({
    id: 'PT_WORDY',
    category: 'style',
    title: 'Clareza',
    message: 'Expressão prolixa ou desgastada.',
    supplemental: true,
    phrases: WORDY,
    messageFor: (f, s) => (/n[íi]vel/i.test(f)
      ? '“A nível de” é considerado modismo; use “em nível de” apenas para níveis reais. Prefira “em relação a” ou “no âmbito de”.'
      : `Para um texto mais direto, prefira “${s}” a “${f}”.`),
  }),
  phraseRule({
    id: 'PT_CHAT_ABBREVIATION',
    category: 'style',
    title: 'Linguagem informal',
    message: 'Abreviação típica de mensagens instantâneas.',
    supplemental: true,
    registers: ['formal', 'neutral'],
    phrases: CHAT_ABBREVIATIONS,
    messageFor: (f, s) => `“${f}” é abreviação de internet. Em textos cuidados, escreva “${s}”.`,
  }),
  phraseRule({
    id: 'PT_COLLOQUIALISM',
    category: 'style',
    title: 'Linguagem informal',
    message: 'Palavra ou expressão coloquial.',
    supplemental: true,
    registers: ['formal'],
    phrases: COLLOQUIALISMS,
    messageFor: (f, s) => `“${f}” é coloquial. Em um texto formal, prefira “${s}”.`,
  }),
  patternRule({
    id: 'PT_ONDE_MOTION',
    category: 'style',
    title: 'Onde × aonde',
    message: 'Com verbos de movimento, a norma padrão pede “aonde” (= a que lugar): “Aonde você vai?”.',
    strictOnly: true,
    pattern: `onde(?=\\s+(?:${alternation(['vai', 'vais', 'vou', 'vamos', 'vão', 'iremos', 'irá', 'foi', 'foram', 'fomos', 'você vai', 'vocês vão', 'ele vai', 'ela vai'])})\\b)`,
    replace: () => 'aonde',
  }),
]

export const portuguese: LanguageDefinition = {
  code: 'pt',
  nativeName: 'Português',
  label: 'Português',
  variants: [
    { code: 'pt-BR', language: 'pt', nativeName: 'Português (Brasil)', label: 'Português (Brasil)', short: 'BR', languageTool: 'pt-BR', dictionary: 'pt-BR' },
    { code: 'pt-PT', language: 'pt', nativeName: 'Português (Portugal)', label: 'Português (Portugal)', short: 'PT', languageTool: 'pt-PT', dictionary: 'pt-PT' },
  ],
  abbreviations: ABBREVIATIONS,
  stopwords: STOPWORDS,
  allowedRepetitions: ALLOWED_REPETITIONS,
  longSentenceWords: 35,
  messages,
  rules,
  syllables: romanceSyllables,
  readability: s => ({ score: fleschPortuguese(s), formula: 'Flesch adaptado ao português (Martins et al., 1996)' }),
}

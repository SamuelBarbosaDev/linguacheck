/**
 * Listas lexicais do português usadas pelas regras.
 * Mantidas separadas para facilitar a revisão por linguistas.
 */
import type { Paradigm } from '../../rules/helpers'

export const ABBREVIATIONS = new Set([
  'sr', 'sra', 'srs', 'sras', 'srta', 'dr', 'dra', 'drs', 'prof', 'profa', 'profs', 'eng', 'arq', 'av', 'r',
  'nº', 'n', 'núm', 'pág', 'págs', 'p', 'pp', 'etc', 'ex', 'exa', 'obs', 'tel', 'cel', 'cia', 'ltda', 'vol',
  'cap', 'art', 'arts', 'fig', 'jr', 'min', 'máx', 'mín', 'aprox', 'v', 'vs', 'a.c', 'd.c', 'i.e', 'e.g',
  'sto', 'sta', 'gen', 'ten', 'sgt', 'gov', 'dep', 'sen', 'pres', 'me', 'ms', 'bel', 'adv', 'cf', 'op',
  'ed', 'trad', 'org', 'coord', 'séc', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set',
  'out', 'nov', 'dez', 'seg', 'qua', 'qui', 'sex', 'sáb', 'dom', 'depto', 'dept', 'tb', 'pç', 'qtd',
])

export const STOPWORDS = new Set([
  'a', 'à', 'ao', 'aos', 'aquela', 'aquelas', 'aquele', 'aqueles', 'aquilo', 'as', 'às', 'até', 'com', 'como',
  'da', 'das', 'de', 'dela', 'delas', 'dele', 'deles', 'depois', 'do', 'dos', 'e', 'ela', 'elas', 'ele',
  'eles', 'em', 'entre', 'era', 'eram', 'essa', 'essas', 'esse', 'esses', 'esta', 'está', 'estamos', 'estão',
  'estas', 'estava', 'estavam', 'este', 'estes', 'estou', 'eu', 'foi', 'fomos', 'for', 'foram', 'fosse',
  'há', 'isso', 'isto', 'já', 'lhe', 'lhes', 'mais', 'mas', 'me', 'mesmo', 'mesma', 'meu', 'meus', 'minha',
  'minhas', 'muito', 'muita', 'muitos', 'muitas', 'na', 'nas', 'nem', 'no', 'nos', 'nós', 'nossa', 'nossas',
  'nosso', 'nossos', 'num', 'numa', 'não', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo', 'pelos', 'por',
  'qual', 'quando', 'que', 'quem', 'se', 'sem', 'ser', 'seu', 'seus', 'sua', 'suas', 'só', 'também', 'te',
  'tem', 'têm', 'tenho', 'ter', 'teu', 'teus', 'tu', 'tua', 'tuas', 'um', 'uma', 'umas', 'uns', 'você',
  'vocês', 'vos', 'é', 'são', 'sou', 'pois', 'então', 'porque', 'onde', 'ainda', 'assim', 'tudo', 'nada',
  'cada', 'outro', 'outra', 'outros', 'outras', 'sobre', 'desde', 'todo', 'toda', 'todos', 'todas', 'vez',
  'pode', 'podem', 'deve', 'havia', 'seja', 'será', 'tinha', 'quais', 'qualquer', 'bem', 'aqui', 'lá', 'aí',
  'sempre', 'nunca', 'agora', 'hoje', 'apenas', 'também', 'tão', 'tanto', 'coisa', 'fazer', 'pra', 'pro',
  'num', 'dum', 'duma', 'cujo', 'cuja', 'algum', 'alguma', 'alguns', 'algumas', 'nenhum', 'nenhuma',
  'menos', 'pouco', 'pouca', 'poucos', 'poucas', 'vai', 'vou', 'vão', 'ir', 'estar', 'sido', 'tendo',
])

export const ALLOWED_REPETITIONS = new Set(['há', 'ha', 'rs', 'kk', 'blá', 'lero', 'tico', 'tique', 'zum', 'pique', 'reco', 'tim'])

/** Verbos irregulares frequentes: [eu, tu, ele, nós, vós, eles]. */
const IRREGULAR: Paradigm[] = [
  // ser
  ['sou', 'és', 'é', 'somos', 'sois', 'são'],
  ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
  ['era', 'eras', 'era', 'éramos', 'éreis', 'eram'],
  // estar
  ['estou', 'estás', 'está', 'estamos', 'estais', 'estão'],
  ['estive', 'estiveste', 'esteve', 'estivemos', 'estivestes', 'estiveram'],
  ['estava', 'estavas', 'estava', 'estávamos', 'estáveis', 'estavam'],
  // ir
  ['vou', 'vais', 'vai', 'vamos', 'ides', 'vão'],
  ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
  // ter
  ['tenho', 'tens', 'tem', 'temos', 'tendes', 'têm'],
  ['tive', 'tiveste', 'teve', 'tivemos', 'tivestes', 'tiveram'],
  ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tínheis', 'tinham'],
  // vir
  ['venho', 'vens', 'vem', 'vimos', 'vindes', 'vêm'],
  ['vim', 'vieste', 'veio', 'viemos', 'viestes', 'vieram'],
  // fazer
  ['faço', 'fazes', 'faz', 'fazemos', 'fazeis', 'fazem'],
  ['fiz', 'fizeste', 'fez', 'fizemos', 'fizestes', 'fizeram'],
  // poder
  ['posso', 'podes', 'pode', 'podemos', 'podeis', 'podem'],
  ['pude', 'pudeste', 'pôde', 'pudemos', 'pudestes', 'puderam'],
  // querer
  ['quero', 'queres', 'quer', 'queremos', 'quereis', 'querem'],
  // saber
  ['sei', 'sabes', 'sabe', 'sabemos', 'sabeis', 'sabem'],
  ['soube', 'soubeste', 'soube', 'soubemos', 'soubestes', 'souberam'],
  // dar
  ['dou', 'dás', 'dá', 'damos', 'dais', 'dão'],
  ['dei', 'deste', 'deu', 'demos', 'destes', 'deram'],
  // ver
  ['vejo', 'vês', 'vê', 'vemos', 'vedes', 'veem|vêem'],
  // dizer
  ['digo', 'dizes', 'diz', 'dizemos', 'dizeis', 'dizem'],
  ['disse', 'disseste', 'disse', 'dissemos', 'dissestes', 'disseram'],
  // trazer
  ['trago', 'trazes', 'traz', 'trazemos', 'trazeis', 'trazem'],
  ['trouxe', 'trouxeste', 'trouxe', 'trouxemos', 'trouxestes', 'trouxeram'],
]

/**
 * Formas regulares que também são substantivos/preposições muito comuns —
 * ficam de fora para evitar falsos positivos ("ele como pai", "eles para").
 */
const AMBIGUOUS_FORMS = new Set(['como', 'para', 'parte', 'vendo', 'passo', 'conto', 'jogo', 'olho', 'gosto', 'uso', 'trabalho', 'estudo', 'acabo'])

function regular(stem: string, conj: 'ar' | 'er' | 'ir', stem1sg = stem, stemPret1sg = stem): Paradigm[] {
  if (conj === 'ar') {
    return [
      [`${stem1sg}o`, `${stem}as`, `${stem}a`, `${stem}amos`, `${stem}ais`, `${stem}am`],
      [`${stemPret1sg}ei`, `${stem}aste`, `${stem}ou`, `${stem}amos`, `${stem}astes`, `${stem}aram`],
    ]
  }
  const v = conj === 'er' ? 'e' : 'i'
  return [
    [`${stem1sg}o`, `${stem}es`, `${stem}e`, `${stem}${v}mos`, conj === 'er' ? `${stem}eis` : `${stem}is`, `${stem}em`],
    [`${stem}i`, `${stem}${v}ste`, `${stem}${conj === 'er' ? 'eu' : 'iu'}`, `${stem}${v}mos`, `${stem}${v}stes`, `${stem}${v}ram`],
  ]
}

const REGULAR: Paradigm[] = [
  ...regular('fal', 'ar'),
  ...regular('gost', 'ar'),
  ...regular('precis', 'ar'),
  ...regular('ach', 'ar'),
  ...regular('fic', 'ar', 'fic', 'fiqu'),
  ...regular('trabalh', 'ar'),
  ...regular('estud', 'ar'),
  ...regular('mor', 'ar'),
  ...regular('cheg', 'ar', 'cheg', 'chegu'),
  ...regular('pens', 'ar'),
  ...regular('compr', 'ar'),
  ...regular('lev', 'ar'),
  ...regular('deix', 'ar'),
  ...regular('pass', 'ar'),
  ...regular('torn', 'ar'),
  ...regular('encontr', 'ar'),
  ...regular('acab', 'ar'),
  ...regular('ajud', 'ar'),
  ...regular('cont', 'ar'),
  ...regular('com', 'er'),
  ...regular('beb', 'er'),
  ...regular('viv', 'er'),
  ...regular('escrev', 'er'),
  ...regular('entend', 'er'),
  ...regular('aprend', 'er'),
  ...regular('vend', 'er'),
  ...regular('corr', 'er'),
  ...regular('part', 'ir'),
  ...regular('abr', 'ir'),
  ...regular('decid', 'ir'),
  ...regular('assist', 'ir'),
  ...regular('permit', 'ir'),
]

export const PARADIGMS: Paradigm[] = [
  ...IRREGULAR,
  ...REGULAR.map(p => p.map(f => (AMBIGUOUS_FORMS.has(f) ? '' : f)) as unknown as Paradigm),
].map(p => p.map(f => f || '\u0000') as unknown as Paradigm)

/** Determinantes plurais não ambíguos (não funcionam como pronome oblíquo). */
export const PLURAL_DETERMINERS = [
  'uns', 'umas', 'estes', 'estas', 'esses', 'essas', 'aqueles', 'aquelas', 'meus', 'minhas', 'teus', 'tuas',
  'seus', 'suas', 'nossos', 'nossas', 'vossos', 'vossas', 'alguns', 'algumas', 'vários', 'várias',
  'diversos', 'diversas', 'dos', 'das', 'pelos', 'pelas', 'aos', 'às', 'nas', 'desses', 'dessas', 'destes',
  'destas', 'daqueles', 'daquelas', 'nesses', 'nessas', 'nestes', 'nestas', 'dois', 'duas', 'três',
  'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'muitos', 'muitas', 'poucos', 'poucas',
  'quantos', 'quantas', 'tantos', 'tantas', 'certos', 'certas', 'ambos', 'ambas', 'todos os', 'todas as',
]

export const SINGULAR_DETERMINERS = [
  'um', 'uma', 'este', 'esta', 'esse', 'essa', 'aquele', 'aquela', 'meu', 'minha', 'teu', 'tua', 'nosso',
  'nossa', 'algum', 'alguma', 'nenhum', 'nenhuma', 'cada', 'qualquer', 'deste', 'desta', 'desse', 'dessa',
  'neste', 'nesta', 'nesse', 'nessa', 'pelo', 'pela', 'numa', 'num',
]

export const PLURAL_EXCEPTIONS = new Set([
  'que', 'de', 'do', 'da', 'em', 'no', 'na', 'com', 'sem', 'por', 'para', 'pra', 'cujo', 'cuja', 'mais',
  'menos', 'quatro', 'cinco', 'sete', 'oito', 'nove', 'onze', 'doze', 'treze', 'catorze', 'quatorze',
  'quinze', 'dezessete', 'dezoito', 'dezenove', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta',
  'setenta', 'oitenta', 'noventa', 'cem', 'cento', 'mil', 'um', 'uma', 'e', 'ou', 'quanto', 'demais',
  'tal', 'qual', 'quem', 'onde', 'até', 'entre', 'sobre', 'contra', 'desde', 'após', 'perante', 'outro',
  'outra', 'próprio', 'próprios', 'mesmo', 'primeiro', 'segundo', 'terceiro', 'último', 'só', 'sós',
  'meio', 'inteiro', 'cento', 'bilhão', 'milhão', 'trilhão', 'vez', 'deles', 'delas', 'dele', 'dela',
  'isso', 'isto', 'aquilo', 'estar', 'ser', 'ter', 'fazer', 'ir', 'vir', 'dar', 'ver', 'aqui', 'lá', 'já',
])

export function pluralizePt(word: string): string[] {
  const w = word
  if (/ão$/.test(w)) return [w.replace(/ão$/, 'ões'), w.replace(/ão$/, 'ãos'), w.replace(/ão$/, 'ães')]
  if (/[aeiouáéíóúâêô]$/.test(w)) return [`${w}s`]
  if (/[rz]$/.test(w)) return [`${w}es`]
  if (/al$/.test(w)) return [w.replace(/al$/, 'ais')]
  if (/el$/.test(w)) return [w.replace(/el$/, 'éis'), w.replace(/el$/, 'eis')]
  if (/ol$/.test(w)) return [w.replace(/ol$/, 'óis')]
  if (/ul$/.test(w)) return [w.replace(/ul$/, 'uis')]
  if (/il$/.test(w)) return [w.replace(/il$/, 'is'), w.replace(/il$/, 'eis')]
  if (/m$/.test(w)) return [w.replace(/m$/, 'ns')]
  if (/n$/.test(w)) return [`${w}s`, `${w}es`]
  return []
}

export function singularizePt(word: string): string[] {
  const w = word
  const out: string[] = []
  if (/ões$/.test(w)) out.push(w.replace(/ões$/, 'ão'))
  if (/ães$/.test(w)) out.push(w.replace(/ães$/, 'ão'))
  if (/ãos$/.test(w)) out.push(w.replace(/ãos$/, 'ão'))
  if (/ns$/.test(w)) out.push(w.replace(/ns$/, 'm'))
  if (/ais$/.test(w)) out.push(w.replace(/ais$/, 'al'))
  if (/éis$/.test(w)) out.push(w.replace(/éis$/, 'el'))
  if (/óis$/.test(w)) out.push(w.replace(/óis$/, 'ol'))
  if (/uis$/.test(w)) out.push(w.replace(/uis$/, 'ul'))
  if (/[rz]es$/.test(w)) out.push(w.replace(/es$/, ''))
  if (/s$/.test(w)) out.push(w.slice(0, -1))
  return out
}

/** Vocabulário típico de Portugal -> equivalente no Brasil. */
export const PT_PT_TO_BR: Record<string, string> = {
  'autocarro': 'ônibus',
  'autocarros': 'ônibus',
  'comboio': 'trem',
  'comboios': 'trens',
  'telemóvel': 'celular',
  'telemóveis': 'celulares',
  'ecrã': 'tela',
  'ecrãs': 'telas',
  'pequeno-almoço': 'café da manhã',
  'casa de banho': 'banheiro',
  'frigorífico': 'geladeira',
  'equipa': 'equipe',
  'equipas': 'equipes',
  'registo': 'registro',
  'registos': 'registros',
  'de facto': 'de fato',
  'utilizador': 'usuário',
  'utilizadores': 'usuários',
  'ficheiro': 'arquivo',
  'ficheiros': 'arquivos',
  'rapariga': 'garota',
  'raparigas': 'garotas',
  'miúdo': 'garoto',
  'miúdos': 'garotos',
  'sumo': 'suco',
  'talho': 'açougue',
  'passadeira': 'faixa de pedestres',
  'portagem': 'pedágio',
  'guarda-redes': 'goleiro',
  'relvado': 'gramado',
  'propina': 'mensalidade',
  'propinas': 'mensalidades',
  'banda desenhada': 'história em quadrinhos',
  'casa-de-banho': 'banheiro',
  'fixe': 'legal',
  'bué': 'muito',
  'apelido': 'sobrenome',
  'telemóvel pré-pago': 'celular pré-pago',
}

/** Vocabulário típico do Brasil -> equivalente em Portugal. */
export const PT_BR_TO_PT: Record<string, string> = {
  'ônibus': 'autocarro',
  'trem': 'comboio',
  'trens': 'comboios',
  'celular': 'telemóvel',
  'celulares': 'telemóveis',
  'café da manhã': 'pequeno-almoço',
  'banheiro': 'casa de banho',
  'geladeira': 'frigorífico',
  'equipe': 'equipa',
  'equipes': 'equipas',
  'registro': 'registo',
  'registros': 'registos',
  'de fato': 'de facto',
  'usuário': 'utilizador',
  'usuários': 'utilizadores',
  'arquivo': 'ficheiro',
  'arquivos': 'ficheiros',
  'garota': 'rapariga',
  'garotas': 'raparigas',
  'suco': 'sumo',
  'sucos': 'sumos',
  'açougue': 'talho',
  'pedágio': 'portagem',
  'goleiro': 'guarda-redes',
  'gramado': 'relvado',
  'história em quadrinhos': 'banda desenhada',
  'sobrenome': 'apelido',
  'tela': 'ecrã',
  'mouse': 'rato',
  'xícara': 'chávena',
  'xícaras': 'chávenas',
  'aeromoça': 'hospedeira de bordo',
  'grama': 'relva',
  'sorvete': 'gelado',
  'sorvetes': 'gelados',
  'fila': 'bicha',
}

export const REDUNDANCIES: Record<string, string> = {
  'subir para cima': 'subir',
  'subir pra cima': 'subir',
  'descer para baixo': 'descer',
  'descer pra baixo': 'descer',
  'entrar para dentro': 'entrar',
  'entrar pra dentro': 'entrar',
  'sair para fora': 'sair',
  'sair pra fora': 'sair',
  'elo de ligação': 'elo',
  'encarar de frente': 'encarar',
  'planos para o futuro': 'planos',
  'outra alternativa': 'alternativa',
  'outras alternativas': 'alternativas',
  'surpresa inesperada': 'surpresa',
  'surpresas inesperadas': 'surpresas',
  'conviver junto': 'conviver',
  'conviver juntos': 'conviver',
  'repetir de novo': 'repetir',
  'repetir novamente': 'repetir',
  'repetir outra vez': 'repetir',
  'acabamento final': 'acabamento',
  'consenso geral': 'consenso',
  'consenso unânime': 'consenso',
  'fato real': 'fato',
  'detalhes minuciosos': 'detalhes',
  'pequenos detalhes': 'detalhes',
  'multidão de pessoas': 'multidão',
  'monopólio exclusivo': 'monopólio',
  'certeza absoluta': 'certeza',
  'conclusão final': 'conclusão',
  'criar novos': 'criar',
  'criar novas': 'criar',
  'ganhar grátis': 'ganhar',
  'brinde grátis': 'brinde',
  'brindes grátis': 'brindes',
  'anexo junto': 'anexo',
  'anexar junto': 'anexar',
  'gritar alto': 'gritar',
  'metades iguais': 'metades',
  'exultar de alegria': 'exultar',
  'hemorragia de sangue': 'hemorragia',
  'abertura inaugural': 'inauguração',
  'erário público': 'erário',
  'manter o mesmo': 'manter',
  'manter a mesma': 'manter',
  'goteira no teto': 'goteira',
  'há anos atrás': 'há anos',
  'há muito tempo atrás': 'há muito tempo',
  'há pouco tempo atrás': 'há pouco tempo',
  'há dias atrás': 'há dias',
  'há meses atrás': 'há meses',
  'há semanas atrás': 'há semanas',
  'há horas atrás': 'há horas',
  'há séculos atrás': 'há séculos',
  'há décadas atrás': 'há décadas',
  'empréstimo temporário': 'empréstimo',
  'expressamente proibido': 'proibido',
  'protagonista principal': 'protagonista',
  'protagonistas principais': 'protagonistas',
  'principal protagonista': 'protagonista',
  'sorriso nos lábios': 'sorriso',
  'voltar atrás': 'voltar',
  'retornar de novo': 'retornar',
  'retornar novamente': 'retornar',
  'juntamente com': 'com',
  'todos foram unânimes': 'todos concordaram',
  'labaredas de fogo': 'labaredas',
  'vereador da cidade': 'vereador',
  'introduzir dentro': 'introduzir',
  'amanhecer o dia': 'amanhecer',
  'fato verídico': 'fato',
  'viúva do falecido': 'viúva',
  'como prêmio extra': 'como prêmio',
  'demente mental': 'demente',
  'encontro casual inesperado': 'encontro casual',
  'h horas': 'h',
}

export const WORDY: Record<string, string | string[]> = {
  'a nível de': ['em relação a', 'no âmbito de'],
  'ao nível de': ['em relação a', 'no âmbito de'],
  'devido ao fato de que': 'porque',
  'devido ao fato de': 'porque',
  'pelo fato de que': 'porque',
  'em virtude do fato de que': 'porque',
  'no que diz respeito a': 'quanto a',
  'no que diz respeito ao': 'quanto ao',
  'no que se refere a': 'quanto a',
  'nos dias de hoje': 'hoje',
  'nos dias atuais': 'atualmente',
  'enquanto que': 'enquanto',
  'de forma a': 'para',
  'de modo a': 'para',
  'com o objetivo de': 'para',
  'com a finalidade de': 'para',
  'a fim de que': 'para que',
  'no sentido de': 'para',
  'fazer uma análise': 'analisar',
  'fazer uma avaliação': 'avaliar',
  'realizar uma análise': 'analisar',
  'realizar uma avaliação': 'avaliar',
  'tomar uma decisão': 'decidir',
  'dar início': 'iniciar',
  'dar início a': 'iniciar',
  'fazer uso de': 'usar',
  'em pleno século xxi': 'hoje',
  'sendo que': ['e', 'mas'],
  'em um primeiro momento': 'primeiro',
  'num primeiro momento': 'primeiro',
  'a grande maioria': 'a maioria',
  'na medida em que': ['porque', 'à medida que'],
  'é importante ressaltar que': 'ressalte-se que',
  'vale ressaltar que': 'ressalte-se que',
}

/** Abreviações de internet/chat — inadequadas fora do registro informal. */
export const CHAT_ABBREVIATIONS: Record<string, string> = {
  'vc': 'você',
  'vcs': 'vocês',
  'pq': 'porque',
  'tb': 'também',
  'tbm': 'também',
  'tmb': 'também',
  'q': 'que',
  'blz': 'beleza',
  'msg': 'mensagem',
  'qdo': 'quando',
  'qnd': 'quando',
  'cmg': 'comigo',
  'ctg': 'contigo',
  'hj': 'hoje',
  'agr': 'agora',
  'mt': 'muito',
  'mto': 'muito',
  'mta': 'muita',
  'td': 'tudo',
  'tds': 'todos',
  'obg': 'obrigado',
  'vlw': 'valeu',
  'pfv': 'por favor',
  'pf': 'por favor',
  'sdds': 'saudades',
  'fds': 'fim de semana',
  'n': 'não',
  'nd': 'nada',
  'dps': 'depois',
  'aki': 'aqui',
  'naum': 'não',
  'eh': 'é',
}

/** Coloquialismos — sinalizados apenas no registro formal. */
export const COLLOQUIALISMS: Record<string, string> = {
  'pra': 'para',
  'pras': 'para as',
  'pro': 'para o',
  'pros': 'para os',
  'tá': 'está',
  'tão': 'estão',
  'tô': 'estou',
  'tava': 'estava',
  'tavam': 'estavam',
  'né': 'não é',
  'cê': 'você',
  'num': 'não',
  'beleza': 'certo',
  'valeu': 'obrigado',
  'galera': 'pessoal',
  'cara': 'rapaz',
  'grana': 'dinheiro',
  'bacana': 'interessante',
  'legal': 'interessante',
  'tipo assim': 'por exemplo',
  'aí': 'então',
  'daí': 'então',
  'a gente': 'nós',
  'um monte de': 'muitos',
  'uma porção de': 'muitos',
  'show de bola': 'excelente',
}

/**
 * English (US and UK).
 *
 * Rules focus on high-precision patterns: a/an, homophones (your/you're,
 * its/it's, then/than, there/their), "could of", subject–verb agreement
 * with pronouns, fewer/less, redundancies, wordiness, informal register
 * and US/UK vocabulary. US/UK spelling (color/colour, -ize/-ise) is handled
 * by the variant-specific Hunspell dictionaries.
 */
import { agreementRule, patternRule, phraseRule, previousWord } from '../../rules/helpers'
import { createCommonRules } from '../../rules/common'
import type { CommonMessages, LanguageDefinition, Rule } from '../../rules/types'
import type { Paradigm } from '../../rules/helpers'
import { englishSyllables, fleschEnglish } from '../../text/readability'

const messages: CommonMessages = {
  categoryTitles: { spelling: 'Spelling', grammar: 'Grammar', punctuation: 'Punctuation', style: 'Style' },
  spelling: {
    title: 'Possible spelling mistake',
    message: w => `“${w}” was not found in the dictionary.`,
  },
  doubleSpace: 'There is more than one space between words.',
  spaceBeforePunctuation: 'Don’t put a space before this punctuation mark.',
  missingSpaceAfter: 'Add a space after the punctuation mark.',
  repeatedPunctuation: 'Repeated punctuation mark.',
  exaggeratedPunctuation: 'Repeated punctuation looks informal. Use a single mark.',
  wordRepetition: w => (w ? `The word “${w}” is repeated.` : 'Repeated word.'),
  sentenceCapital: 'A sentence should start with a capital letter.',
  unbalancedParenthesis: 'Unmatched parenthesis or bracket.',
  unbalancedQuotes: 'Unmatched quotation mark.',
  longSentence: n => `This sentence has ${n} words. Long sentences are harder to read; consider splitting it.`,
  repeatedWordNearby: w => `You used “${w}” very recently. Consider a synonym to avoid repetition.`,
  missingFinalPunctuation: 'The paragraph ends without final punctuation.',
  spaceInsideBrackets: 'Don’t put spaces right inside parentheses.',
  dash: 'Use a dash (— or –) rather than a hyphen to set off a phrase.',
  titles: {
    whitespace: 'Whitespace',
    punctuation: 'Punctuation',
    repetition: 'Repetition',
    capitalization: 'Capitalization',
    brackets: 'Brackets and quotes',
    longSentence: 'Long sentence',
    style: 'Style',
  },
}

const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'e.g', 'i.e', 'eg', 'ie', 'approx', 'dept',
  'est', 'fig', 'inc', 'ltd', 'co', 'corp', 'no', 'vol', 'p', 'pp', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul',
  'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'u.s', 'u.k',
  'a.m', 'p.m', 'ave', 'blvd', 'gen', 'gov', 'sen', 'rep', 'capt', 'lt', 'col', 'sgt', 'ph.d', 'cf', 'al',
])

const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'because',
  'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does',
  'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he',
  'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
  'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off',
  'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'out', 'over', 'own', 'same', 'she', 'should', 'so',
  'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those',
  'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where',
  'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'also', 'many',
  'much', 'may', 'might', 'must', 'shall', 'still', 'every', 'there', 'thing', 'things', 'would', 'which',
  'make', 'made', 'like', 'well', 'even', 'really', 'going', 'know', 'think', 'want', 'people', 'time',
])

const ALLOWED_REPETITIONS = new Set(['had', 'that', 'is', 'ha', 'bye', 'no', 'very', 'so', 'knock', 'tsk', 'yada', 'cha', 'bla', 'blah', 'la', 'hip'])

/** Vowel-letter words pronounced with a consonant sound ("a university"). */
const CONSONANT_SOUND = /^(?:uni(?!n|mp|ns|nt|nd|nf|nh|nl|nr|nsp|nsu|nt)|use|usu|ura|ure|uro|uti|eu|ewe|one|once|ufo|ukr|uga|ubiq|uvu|utop)/i
/** Consonant-letter words pronounced with a vowel sound ("an hour"). */
const VOWEL_SOUND = /^(?:hour|honest|honou?r|heir|herb(?!al|ert)|x-|mba\b)/i

const PARADIGMS: Paradigm[] = [
  // present: I, you(sg), he/she/it, we, you(pl), they
  ['am', 'are', 'is', 'are', 'are', 'are'],
  ['was', 'were', 'was', 'were', 'were', 'were'],
  ['have', 'have', 'has', 'have', 'have', 'have'],
  ['do', 'do', 'does', 'do', 'do', 'do'],
  ["don’t|don't", "don’t|don't", "doesn’t|doesn't", "don’t|don't", "don’t|don't", "don’t|don't"],
  ["wasn’t|wasn't", "weren’t|weren't", "wasn’t|wasn't", "weren’t|weren't", "weren’t|weren't", "weren’t|weren't"],
  ["haven’t|haven't", "haven’t|haven't", "hasn’t|hasn't", "haven’t|haven't", "haven’t|haven't", "haven’t|haven't"],
]

const REDUNDANCIES: Record<string, string> = {
  'free gift': 'gift',
  'past history': 'history',
  'end result': 'result',
  'future plans': 'plans',
  'added bonus': 'bonus',
  'advance planning': 'planning',
  'basic fundamentals': 'fundamentals',
  'close proximity': 'proximity',
  'each and every': 'each',
  'final outcome': 'outcome',
  'unexpected surprise': 'surprise',
  'atm machine': 'ATM',
  'pin number': 'PIN',
  'lcd display': 'LCD',
  'revert back': 'revert',
  'return back': 'return',
  'repeat again': 'repeat',
  'absolutely essential': 'essential',
  'completely eliminate': 'eliminate',
  'completely destroyed': 'destroyed',
  'combine together': 'combine',
  'merge together': 'merge',
  'join together': 'join',
  'collaborate together': 'collaborate',
  'new innovation': 'innovation',
  'new innovations': 'innovations',
  'true fact': 'fact',
  'true facts': 'facts',
  'past experience': 'experience',
  'past experiences': 'experiences',
  'over exaggerate': 'exaggerate',
  'still remains': 'remains',
  'sum total': 'total',
  'very unique': 'unique',
  'reason why': 'reason',
  'the reason is because': 'the reason is that',
  'first began': 'began',
  'first started': 'started',
  'plan ahead': 'plan',
  'protest against': 'protest',
  'safe haven': 'haven',
  'circle around': 'circle',
  'empty space': 'space',
  'mutual cooperation': 'cooperation',
  'general consensus': 'consensus',
  'consensus of opinion': 'consensus',
  'armed gunman': 'gunman',
  'cancel out': 'cancel',
  'estimated at about': 'estimated at',
  'exact same': 'same',
}

const WORDY: Record<string, string | string[]> = {
  'in order to': 'to',
  'due to the fact that': 'because',
  'owing to the fact that': 'because',
  'in light of the fact that': 'because',
  'despite the fact that': 'although',
  'at this point in time': 'now',
  'at the present time': 'now',
  'in the event that': 'if',
  'a large number of': 'many',
  'a majority of': 'most',
  'has the ability to': 'can',
  'have the ability to': 'can',
  'is able to': 'can',
  'in spite of the fact that': 'although',
  'for the purpose of': 'to',
  'with regard to': ['about', 'regarding'],
  'with respect to': ['about', 'regarding'],
  'in the near future': 'soon',
  'on a daily basis': 'daily',
  'on a regular basis': 'regularly',
  'until such time as': 'until',
  'it is important to note that': 'note that',
  'make a decision': 'decide',
  'come to a conclusion': 'conclude',
  'give consideration to': 'consider',
  'take into consideration': 'consider',
  'prior to': 'before',
  'subsequent to': 'after',
  'in close proximity to': 'near',
  'in the process of': '',
}

const CHAT_ABBREVIATIONS: Record<string, string> = {
  'u': 'you',
  'ur': 'your',
  'r': 'are',
  'pls': 'please',
  'plz': 'please',
  'thx': 'thanks',
  'tnx': 'thanks',
  'btw': 'by the way',
  'imo': 'in my opinion',
  'imho': 'in my humble opinion',
  'idk': 'I don’t know',
  'lol': '',
  'omg': '',
  'b4': 'before',
  'gr8': 'great',
  'cuz': 'because',
  'coz': 'because',
  'tho': 'though',
  'thru': 'through',
  'msg': 'message',
  'bc': 'because',
  'smth': 'something',
}

const COLLOQUIALISMS: Record<string, string> = {
  'gonna': 'going to',
  'wanna': 'want to',
  'gotta': 'have to',
  'kinda': 'kind of',
  'sorta': 'sort of',
  'dunno': 'don’t know',
  'lemme': 'let me',
  'gimme': 'give me',
  'yeah': 'yes',
  'yep': 'yes',
  'nope': 'no',
  'stuff': 'things',
  'a lot of': 'many',
  'lots of': 'many',
  'kids': 'children',
  'guys': 'everyone',
  'okay': 'acceptable',
  'pretty much': 'almost',
  'awesome': 'excellent',
  'cool': 'good',
  'get rid of': 'eliminate',
}

const US_TO_UK: Record<string, string> = {
  'apartment': 'flat',
  'elevator': 'lift',
  'truck': 'lorry',
  'trucks': 'lorries',
  'sidewalk': 'pavement',
  'cookie': 'biscuit',
  'cookies': 'biscuits',
  'french fries': 'chips',
  'gasoline': 'petrol',
  'diaper': 'nappy',
  'diapers': 'nappies',
  'vacation': 'holiday',
  'zip code': 'postcode',
  'cell phone': 'mobile phone',
  'parking lot': 'car park',
  'garbage can': 'bin',
  'trash can': 'bin',
  'fall semester': 'autumn term',
  'gotten': 'got',
  'faucet': 'tap',
  'freeway': 'motorway',
  'subway': 'underground',
  'eraser': 'rubber',
}

const UK_TO_US: Record<string, string> = {
  'lorry': 'truck',
  'lorries': 'trucks',
  'biscuit': 'cookie',
  'biscuits': 'cookies',
  'petrol': 'gas',
  'nappy': 'diaper',
  'nappies': 'diapers',
  'postcode': 'zip code',
  'mobile phone': 'cell phone',
  'car park': 'parking lot',
  'whilst': 'while',
  'amongst': 'among',
  'motorway': 'freeway',
  'fortnight': 'two weeks',
  'flatmate': 'roommate',
}

const rules: Rule[] = [
  ...createCommonRules({
    prefix: 'EN',
    messages,
    dashReplacement: ' — ',
    // ‘ ’ ficam de fora: ’ também é apóstrofo ("don’t").
    quotePairs: [['“', '”']],
  }),

  patternRule({
    id: 'EN_LOWERCASE_I',
    category: 'spelling',
    title: 'Capitalization',
    message: 'The pronoun “I” is always capitalized.',
    pattern: /(?<![\p{L}'’.\-/])i(?=(?:'|’)?(?:m|d|ll|ve)?(?![\p{L}\-/.]))/gu,
    replace: () => 'I',
    keepCase: false,
  }),
  patternRule({
    id: 'EN_A_AN',
    category: 'grammar',
    title: 'A vs. an',
    message: 'Use “an” before a vowel sound and “a” before a consonant sound.',
    pattern: '(a|an)\\s+([\\p{L}][\\p{L}\'’-]*)',
    target: 1,
    replace: (m) => {
      const art = m[1]!.toLowerCase()
      const word = m[2]!
      // Acronyms and single letters are pronounced letter by letter — too ambiguous.
      if (word.length > 1 && word === word.toUpperCase()) return null
      if (word.length === 1) return null
      const vowelSound = VOWEL_SOUND.test(word) || (/^[aeiou]/i.test(word) && !CONSONANT_SOUND.test(word))
      if (art === 'a' && vowelSound) return 'an'
      if (art === 'an' && !vowelSound) return 'a'
      return null
    },
    messageFor: m => (m[1]!.toLowerCase() === 'a'
      ? `Use “an” before “${m[2]}”, which starts with a vowel sound.`
      : `Use “a” before “${m[2]}”, which starts with a consonant sound.`),
  }),
  patternRule({
    id: 'EN_YOUR_YOURE',
    category: 'grammar',
    title: 'Your vs. you’re',
    message: '“You’re” is short for “you are”; “your” shows possession.',
    pattern: '(your)(?=\\s+(?:welcome|going|right|wrong|not|being|doing|the best|so|very|too|always|never|probably|definitely|really|gonna|already|still|getting|making|coming|looking|trying|kidding|joking)\\b)',
    target: 1,
    replace: () => 'you’re',
  }),
  patternRule({
    id: 'EN_YOURE_YOUR',
    category: 'grammar',
    title: 'Your vs. you’re',
    message: '“Your” shows possession; “you’re” means “you are”.',
    pattern: '(you[\'’]re)(?=\\s+(?:own|car|house|name|family|mother|father|friend|friends|job|phone|money|life|book|dog|cat|account|password|email|order|help|support)\\b)',
    target: 1,
    replace: () => 'your',
  }),
  patternRule({
    id: 'EN_ITS_ITS',
    category: 'grammar',
    title: 'Its vs. it’s',
    message: '“It’s” means “it is” or “it has”; “its” is possessive.',
    pattern: '(its)(?=\\s+(?:a|an|the|been|not|going|very|so|too|time|raining|okay|ok|true|important|possible|hard|easy|clear|obvious|never|always|just|really)\\b)',
    target: 1,
    replace: () => 'it’s',
  }),
  patternRule({
    id: 'EN_ITS_POSSESSIVE',
    category: 'grammar',
    title: 'Its vs. it’s',
    message: '“Its” (no apostrophe) is the possessive form.',
    pattern: '(it[\'’]s)(?=\\s+own\\b)',
    target: 1,
    replace: () => 'its',
  }),
  patternRule({
    id: 'EN_THEN_THAN',
    category: 'grammar',
    title: 'Then vs. than',
    message: 'Use “than” for comparisons and “then” for time or sequence.',
    pattern: '((?:more|less|better|worse|rather|bigger|smaller|faster|slower|greater|higher|lower|older|younger|larger|longer|shorter|easier|harder|other|fewer|stronger|cheaper)\\s+)(then)(?![\\p{L}])',
    target: 2,
    replace: () => 'than',
  }),
  patternRule({
    id: 'EN_COULD_OF',
    category: 'grammar',
    title: 'Could have',
    message: '“Could of”, “should of” and “would of” are mishearings of “could’ve” — write “could have”.',
    pattern: '(could|should|would|must|might|may)\\s+(of)(?=\\s)',
    target: 2,
    replace: () => 'have',
  }),
  patternRule({
    id: 'EN_THEIR_THERE',
    category: 'grammar',
    title: 'There vs. their',
    message: '“There” indicates place or existence (“there is”); “their” is possessive.',
    pattern: '(their)(?=\\s+(?:is|are|was|were|will be|has been|have been)\\b)',
    target: 1,
    replace: (m, ctx) => {
      const prev = previousWord(ctx.text, m.index)
      if (prev && /^(of|in|on|for|to|with|at|by|from|about)$/.test(prev)) return null
      return 'there'
    },
  }),
  patternRule({
    id: 'EN_THERE_THEIR',
    category: 'grammar',
    title: 'There vs. their',
    message: '“Their” is the possessive form (“their house”).',
    pattern: '(there)(?=\\s+(?:own|car|cars|house|houses|children|kids|parents|friends|names?|family|families|home|homes|job|jobs|lives|money)\\b)',
    target: 1,
    replace: () => 'their',
  }),
  patternRule({
    id: 'EN_SUPPOSED_TO',
    category: 'grammar',
    title: 'Supposed to',
    message: 'The expression is “supposed to” / “used to”.',
    pattern: '(was|were|is|are|am|be|been|not)\\s+(suppose|use)(?=\\s+to\\b)',
    target: 2,
    replace: m => `${m[2]!.toLowerCase() === 'use' ? 'used' : 'supposed'}`,
  }),
  patternRule({
    id: 'EN_ALOT',
    category: 'spelling',
    title: 'Spelling',
    message: '“A lot” is always written as two words.',
    pattern: 'alot',
    replace: () => 'a lot',
  }),
  patternRule({
    id: 'EN_IRREGARDLESS',
    category: 'grammar',
    title: 'Nonstandard word',
    message: '“Irregardless” is nonstandard; use “regardless”.',
    pattern: 'irregardless',
    replace: () => 'regardless',
  }),
  patternRule({
    id: 'EN_LESS_FEWER',
    category: 'grammar',
    title: 'Fewer vs. less',
    message: 'Use “fewer” with countable nouns and “less” with uncountable nouns.',
    pattern: '(less)(?=\\s+(?:people|things|cars|items|mistakes|errors|words|problems|books|students|employees|options|choices|calories|hours|days|questions|issues|bugs|steps|points|members|users|customers)\\b)',
    target: 1,
    replace: () => 'fewer',
  }),
  patternRule({
    id: 'EN_AINT',
    category: 'grammar',
    title: 'Nonstandard contraction',
    message: '“Ain’t” is nonstandard. Use “am not”, “isn’t”, “aren’t”, “hasn’t” or “haven’t”.',
    registers: ['formal', 'neutral'],
    pattern: 'ain[\'’]t',
    replace: () => ['isn’t', 'aren’t', 'am not'],
  }),
  patternRule({
    id: 'EN_DOESNT_VERB',
    category: 'grammar',
    title: 'Verb form',
    message: 'After “does/did/doesn’t/didn’t”, use the base form of the verb.',
    pattern: "((?:doesn[’']t|didn[’']t|does not|did not|didn’t)\\s+)(has|was|goes|does|wants|knows|likes|needs|seems|works|makes|gets|says|went|knew|liked|wanted|needed|seemed|worked|made|got|said)(?![\\p{L}])",
    target: 2,
    replace: m => ({ has: 'have', was: 'be', goes: 'go', does: 'do', wants: 'want', knows: 'know', likes: 'like', needs: 'need', seems: 'seem', works: 'work', makes: 'make', gets: 'get', says: 'say', went: 'go', knew: 'know', liked: 'like', wanted: 'want', needed: 'need', seemed: 'seem', worked: 'work', made: 'make', got: 'get', said: 'say' } as Record<string, string>)[m[2]!.toLowerCase()]!,
  }),
  agreementRule({
    id: 'EN_SUBJECT_VERB_AGREEMENT',
    category: 'grammar',
    title: 'Subject–verb agreement',
    message: 'The verb does not agree with the subject.',
    pronouns: { i: 0, he: 2, she: 2, it: 2, we: 3, they: 5 },
    paradigms: PARADIGMS,
    exceptionsBefore: [
      'if', 'wish', 'as', 'though', 'and', 'or', 'nor', 'does', 'did', 'do', 'would', 'should', 'could', 'will',
      'can', 'may', 'might', 'must', 'shall', 'to', 'let', 'make', 'made', 'help', 'than', 'whether', 'that',
      'what', 'how', 'where', 'why', 'when',
    ],
    exceptionsAfter: ['to'],
    messageFor: (p, f, e) => `With the subject “${p}”, use “${e}” instead of “${f}”.`,
  }),
  patternRule({
    id: 'EN_YOU_WAS',
    category: 'grammar',
    title: 'Subject–verb agreement',
    message: '“You” takes “were”, even when it refers to one person.',
    pattern: '(you)\\s+(was|wasn[\'’]t|is|isn[\'’]t|has|hasn[\'’]t|does|doesn[\'’]t)(?![\\p{L}])',
    target: 2,
    replace: (m, ctx) => {
      const prev = previousWord(ctx.text, m.index)
      if (prev && /^(if|that|thank|to|for|with|as|and|or|than|do|does|did|will|would|can|could|let|see|tell|told|give|gave|ask|asked|show|help|make|made|got|bring|send|sent|love|miss|want|need|like|know)$/.test(prev)) return null
      const map: Record<string, string> = { was: 'were', 'wasn\'t': 'weren’t', 'wasn’t': 'weren’t', is: 'are', 'isn\'t': 'aren’t', 'isn’t': 'aren’t', has: 'have', 'hasn\'t': 'haven’t', 'hasn’t': 'haven’t', does: 'do', 'doesn\'t': 'don’t', 'doesn’t': 'don’t' }
      return map[m[2]!.toLowerCase()] ?? null
    },
  }),
  patternRule({
    id: 'EN_COULD_CARE_LESS',
    category: 'style',
    title: 'Idiom',
    message: 'The standard idiom is “couldn’t care less”.',
    pattern: 'could\\s+care\\s+less',
    replace: () => 'couldn’t care less',
  }),
  patternRule({
    id: 'EN_MYSELF_SUBJECT',
    category: 'grammar',
    title: 'Pronoun',
    message: 'Use “I” as a subject, not “myself”.',
    pattern: '(?<=(?:and|or)\\s+)(myself)(?=\\s+(?:am|are|were|was|will|have|went|did|can|would|should)\\b)',
    target: 1,
    replace: () => 'I',
  }),
  patternRule({
    id: 'EN_BETWEEN_YOU_AND_I',
    category: 'grammar',
    title: 'Pronoun',
    message: 'After a preposition, use the object pronoun: “between you and me”.',
    pattern: '((?:between|for|with|to|from)\\s+(?:you|him|her|them|us)\\s+and\\s+)(I)(?![\\p{L}’\'])',
    target: 2,
    replace: () => 'me',
    keepCase: false,
  }),

  phraseRule({
    id: 'EN_REDUNDANCY',
    category: 'style',
    title: 'Redundancy',
    message: 'Redundant phrase.',
    supplemental: true,
    phrases: REDUNDANCIES,
    messageFor: (f, s) => `“${f}” is redundant. “${s}” is enough.`,
  }),
  phraseRule({
    id: 'EN_WORDY',
    category: 'style',
    title: 'Wordiness',
    message: 'Wordy phrase.',
    supplemental: true,
    phrases: WORDY,
    messageFor: (f, s) => (s ? `For more concise writing, use “${s}” instead of “${f}”.` : `“${f}” can usually be removed.`),
  }),
  phraseRule({
    id: 'EN_CHAT_ABBREVIATION',
    category: 'style',
    title: 'Informal language',
    message: 'Text-message abbreviation.',
    supplemental: true,
    registers: ['formal', 'neutral'],
    phrases: CHAT_ABBREVIATIONS,
    messageFor: (f, s) => (s ? `“${f}” is a text-message abbreviation. Write “${s}” in careful writing.` : `“${f}” is a text-message abbreviation; avoid it in careful writing.`),
  }),
  phraseRule({
    id: 'EN_COLLOQUIALISM',
    category: 'style',
    title: 'Informal language',
    message: 'Colloquial word or phrase.',
    supplemental: true,
    registers: ['formal'],
    phrases: COLLOQUIALISMS,
    messageFor: (f, s) => `“${f}” is informal. In formal writing, prefer “${s}”.`,
  }),
  phraseRule({
    id: 'EN_GB_VOCABULARY',
    category: 'style',
    title: 'Regional variant',
    message: 'American English term.',
    supplemental: true,
    variants: ['en-GB'],
    phrases: US_TO_UK,
    messageFor: (f, s) => `“${f}” is typical of American English. In British English, “${s}” is more common.`,
  }),
  phraseRule({
    id: 'EN_US_VOCABULARY',
    category: 'style',
    title: 'Regional variant',
    message: 'British English term.',
    supplemental: true,
    variants: ['en-US'],
    phrases: UK_TO_US,
    messageFor: (f, s) => `“${f}” is typical of British English. In American English, “${s}” is more common.`,
  }),
]

export const english: LanguageDefinition = {
  code: 'en',
  nativeName: 'English',
  label: 'Inglês',
  variants: [
    { code: 'en-US', language: 'en', nativeName: 'English (US)', label: 'Inglês (EUA)', short: 'US', languageTool: 'en-US', dictionary: 'en-US' },
    { code: 'en-GB', language: 'en', nativeName: 'English (UK)', label: 'Inglês (Reino Unido)', short: 'UK', languageTool: 'en-GB', dictionary: 'en-GB' },
  ],
  abbreviations: ABBREVIATIONS,
  stopwords: STOPWORDS,
  allowedRepetitions: ALLOWED_REPETITIONS,
  longSentenceWords: 30,
  messages,
  rules,
  syllables: englishSyllables,
  readability: s => ({ score: fleschEnglish(s), formula: 'Flesch Reading Ease' }),
}

import { describe, expect, it } from 'vitest'
import { analyze } from '~/engine/engines/local/analyze'
import { VARIANTS } from '~/engine/languages'
import type { CheckOptions, VariantCode } from '~/engine/types'
import { getSpeller } from './speller'

async function check(variant: VariantCode, text: string, opts: Partial<CheckOptions> = {}) {
  const speller = await getSpeller(VARIANTS[variant].dictionary)
  return analyze(text, { variant, register: 'neutral', strict: false, personalWords: [], ...opts }, { speller, suggestionBudgetMs: 5000 })
}

/** Espera que `text` gere a regra `rule` no trecho `span`, sugerindo `fix`. */
async function expectIssue(variant: VariantCode, text: string, rule: string, span: string, fix?: string) {
  const issues = await check(variant, text)
  const hit = issues.find(i => i.ruleId === rule && i.text === span)
  expect(hit, `${rule} em “${span}” — encontrados: ${issues.map(i => `${i.ruleId}:${i.text}`).join(', ')}`).toBeDefined()
  if (fix !== undefined) expect(hit!.replacements).toContain(fix)
}

async function expectClean(variant: VariantCode, text: string) {
  const issues = await check(variant, text)
  expect(issues.map(i => `${i.ruleId}:${i.text}`)).toEqual([])
}

describe('português', () => {
  it.each([
    ['Eu vai na escola.', 'PT_SUBJECT_VERB_AGREEMENT', 'vai', 'vou'],
    ['Eles tem razão.', 'PT_SUBJECT_VERB_AGREEMENT', 'tem', 'têm'],
    ['Haviam muitas pessoas na festa.', 'PT_HAVER_IMPESSOAL', 'Haviam', 'Havia'],
    ['Fazem três anos que não o vejo.', 'PT_FAZER_IMPESSOAL', 'Fazem', 'Faz'],
    ['Moro aqui a dois anos.', 'PT_HA_TIME_PAST', 'a', 'há'],
    ['Chegamos as 10h ao local.', 'PT_CRASE_HOURS', 'as', 'às'],
    ['As vezes eu esqueço.', 'PT_AS_VEZES', 'As', 'Às'],
    ['Ela ficou meia cansada.', 'PT_MEIO_ADV', 'meia', 'meio'],
    ['É para mim fazer isso?', 'PT_MIM_INFINITIVE', 'mim', 'eu'],
    ['Entre eu e você não há segredos.', 'PT_ENTRE_EU', 'eu', 'mim'],
    ['Os menino chegaram cedo.', 'PT_NOUN_AGREEMENT_ARTICLE', 'menino', 'meninos'],
    ['Gosto de todas as pessoa daqui.', 'PT_NOUN_AGREEMENT', 'pessoa', 'pessoas'],
    ['Aluga-se casas no centro.', 'PT_PASSIVA_SINTETICA', 'Aluga-se', 'Alugam-se'],
    ['Vou estar enviando o relatório.', 'PT_GERUNDISMO', 'Vou estar enviando', 'Vou enviar'],
    ['Fiz isso, mais ele não gostou.', 'PT_MAS_MAIS', 'mais', 'mas'],
    ['Ele está de mal humor.', 'PT_MAL_MAU_ADJ', 'mal', 'mau'],
    ['Precisamos subir para cima.', 'PT_REDUNDANCY', 'subir para cima', 'subir'],
    ['A gente não sabe o que voce quer.', 'HUNSPELL_PT_BR', 'voce', 'você'],
    ['Fui ao cinema  ontem.', 'PT_DOUBLE_SPACE', '  ', ' '],
    ['Eu gosto disso , mas não muito.', 'PT_SPACE_BEFORE_PUNCT', ' ,', ','],
  ])('detecta: %s', (text, rule, span, fix) => expectIssue('pt-BR', text, rule, span, fix))

  it('distingue PT-BR e PT-PT', async () => {
    await expectIssue('pt-BR', 'O autocarro chegou atrasado.', 'PT_BR_LEXICON', 'autocarro', 'ônibus')
    await expectIssue('pt-PT', 'Estou fazendo o trabalho.', 'PT_PT_GERUND', 'Estou fazendo', 'Estou a fazer')
    await expectIssue('pt-PT', 'A recepção foi ótima.', 'HUNSPELL_PT_PT', 'recepção', 'receção')
  })

  it.each([
    'É difícil para mim entender isso.',
    'Eu os vi ontem na praça.',
    'Eu as encontrei no mercado.',
    'Ela e eu fomos ao cinema.',
    'Daqui a dois anos tudo muda.',
    'Todas as vezes que saio, chove.',
    'Precisa-se de vendedores.',
    'Maria comprou dois livros e um caderno.',
  ])('sem falso positivo: %s', text => expectClean('pt-BR', text))

  it('respeita o registro e o dicionário pessoal', async () => {
    const neutral = await check('pt-BR', 'Vc sabe pq ele saiu?')
    expect(neutral.some(i => i.ruleId === 'PT_CHAT_ABBREVIATION')).toBe(true)
    const informal = await check('pt-BR', 'Vc sabe pq ele saiu?', { register: 'informal' })
    expect(informal.some(i => i.ruleId === 'PT_CHAT_ABBREVIATION')).toBe(false)
    const personal = await check('pt-BR', 'O Xablau chegou. xablau é legal.', { personalWords: ['xablau'] })
    expect(personal.some(i => i.ruleId.startsWith('HUNSPELL'))).toBe(false)
  })
})

describe('english', () => {
  it.each([
    ['He don\'t know.', 'EN_SUBJECT_VERB_AGREEMENT', 'don\'t', 'doesn’t'],
    ['It was an university.', 'EN_A_AN', 'an', 'a'],
    ['I ate a apple.', 'EN_A_AN', 'a', 'an'],
    ['Its a nice day.', 'EN_ITS_ITS', 'Its', 'It’s'],
    ['This is better then that.', 'EN_THEN_THAN', 'then', 'than'],
    ['I could of done it.', 'EN_COULD_OF', 'of', 'have'],
    ['You was right.', 'EN_YOU_WAS', 'was', 'were'],
    ['There are less people here.', 'EN_LESS_FEWER', 'less', 'fewer'],
    ['Their is a problem.', 'EN_THEIR_THERE', 'Their', 'There'],
    ['This is for the the team.', 'EN_WORD_REPETITION', ' the', ''],
    ['It is a free gift.', 'EN_REDUNDANCY', 'free gift', 'gift'],
    ['We did it in order to win.', 'EN_WORDY', 'in order to', 'to'],
  ])('detects: %s', (text, rule, span, fix) => expectIssue('en-US', text, rule, span, fix))

  it('distinguishes US and UK spelling', async () => {
    await expectIssue('en-US', 'My favourite colour is blue.', 'HUNSPELL_EN_US', 'colour', 'color')
    await expectIssue('en-GB', 'My favorite color is blue.', 'HUNSPELL_EN_GB', 'color', 'colour')
  })

  it.each([
    'If he were here, he would help.',
    'Does he have a car?',
    'I wish I were taller.',
    'She had had enough of it.',
    'It was an honest mistake by a European user.',
    'We have a one-time offer for an hour.',
  ])('no false positive: %s', text => expectClean('en-US', text))
})

describe('español', () => {
  it.each([
    ['Como estas?', 'ES_OPENING_MARKS', 'Como', '¿Cómo'],
    ['Habían muchas personas allí.', 'ES_HABER_IMPERSONAL', 'Habían', 'Había'],
    ['Pienso de que es verdad.', 'ES_DEQUEISMO', ' de', ''],
    ['Me alegro que estés bien.', 'ES_QUEISMO', 'Me alegro que', 'Me alegro de que'],
    ['La agua está fría.', 'ES_EL_AGUA', 'La', 'El'],
    ['Nosotros va al cine.', 'ES_SUBJECT_VERB_AGREEMENT', 'va', 'vamos'],
    ['Ya a sido suficiente.', 'ES_A_HA_PARTICIPLE', 'a', 'ha'],
    ['Haber si vienes mañana.', 'ES_HABER_A_VER', 'Haber', 'A ver'],
    ['¿Que quieres comer?', 'ES_INTERROGATIVE_ACCENT', 'Que', 'Qué'],
    ['Los niño juegan en el parque.', 'ES_NOUN_AGREEMENT', 'niño', 'niños'],
  ])('detecta: %s', (text, rule, span, fix) => expectIssue('es-ES', text, rule, span, fix))

  it('considera variantes regionales y voseo', async () => {
    await expectIssue('es-419', 'Compré un ordenador nuevo.', 'ES_LATAM_LEXICON', 'ordenador', 'computadora')
    await expectIssue('es-ES', 'Vos sos muy bueno.', 'ES_VOSEO', 'sos', 'eres')
    const ar = await check('es-AR', 'Vos sos muy bueno.')
    expect(ar.some(i => i.ruleId === 'ES_VOSEO')).toBe(false)
  })

  it.each([
    'Oye, ¿vienes mañana?',
    'Va a haber una reunión el lunes.',
    'Ella y yo fuimos al cine.',
  ])('sin falso positivo: %s', text => expectClean('es-ES', text))
})

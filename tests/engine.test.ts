import { describe, expect, it } from 'vitest'
import { detectLanguage } from '~/engine/detect'
import { applyAll, diffTexts, shiftIssues } from '~/engine/edit'
import { cleanMessage, cleanTitle, mapCategory } from '~/engine/engines/languagetool/LanguageToolEngine'
import { mergeIssues } from '~/engine/merge'
import { englishSyllables, romanceSyllables } from '~/engine/text/readability'
import { splitSentences } from '~/engine/text/tokenize'
import type { Issue } from '~/engine/types'

const issue = (offset: number, text: string, extra: Partial<Issue> = {}): Issue => ({
  id: `t:${offset}`, offset, length: text.length, category: 'spelling', ruleId: 'R', title: '', message: '',
  replacements: [], source: 'local', text, ...extra,
})

describe('detecção de idioma', () => {
  it.each([
    ['Eu não sei se você vai conseguir chegar a tempo para a reunião de hoje.', 'pt', 'pt-BR'],
    ['O utilizador guardou o ficheiro e está a trabalhar no ecrã novo.', 'pt', 'pt-PT'],
    ['I think we should leave now because the traffic is getting worse.', 'en', undefined],
    ['My favourite colour is the one I realised at the theatre.', 'en', 'en-GB'],
    ['No sé si vosotros tenéis tiempo para venir a la fiesta del sábado.', 'es', 'es-ES'],
    ['Vos sabés que sos re importante para nosotros, che.', 'es', 'es-AR'],
  ])('%s', (text, language, variant) => {
    const d = detectLanguage(text)!
    expect(d.language).toBe(language)
    if (variant) expect(d.variant).toBe(variant)
  })

  it('não arrisca com textos curtos', () => {
    expect(detectLanguage('ok')).toBeNull()
  })
})

describe('edição', () => {
  it('calcula a alteração mínima', () => {
    expect(diffTexts('casa azul', 'casa verde azul')).toEqual({ offset: 5, removed: 0, inserted: 'verde ' })
  })

  it('reposiciona e descarta destaques', () => {
    const issues = [issue(0, 'voce'), issue(7, 'voce')]
    const a = 'Oi, voce e voce'
    const shifted = shiftIssues(issues, diffTexts('voce e voce', a)!, a)
    expect(shifted.map(i => i.offset)).toEqual([4, 11])
    // a segunda "grudou" em uma letra nova e é descartada
    const b = 'Oi, voce e vocex'
    expect(shiftIssues(shifted, diffTexts(a, b)!, b).map(i => i.offset)).toEqual([4])
  })

  it('aplica todas as correções sem sobreposição', () => {
    const text = 'Eu vai e voce vem'
    const out = applyAll(text, [
      issue(3, 'vai', { replacements: ['vou'] }),
      issue(9, 'voce', { replacements: ['você'] }),
      issue(9, 'voce vem', { replacements: ['x'] }),
    ])
    expect(out.text).toBe('Eu vou e você vem')
    expect(out.applied).toBe(2)
  })

  it('mescla: LanguageTool + regras suplementares sem sobreposição', () => {
    const local = [issue(0, 'abc'), issue(10, 'xyz', { supplemental: true }), issue(1, 'bc', { supplemental: true })]
    const remote = [issue(0, 'abc', { source: 'languagetool' })]
    expect(mergeIssues(local, remote).map(i => `${i.source}:${i.offset}`)).toEqual(['languagetool:0', 'local:10'])
    expect(mergeIssues(local, null)).toHaveLength(3)
  })
})

describe('LanguageTool', () => {
  it('mapeia categorias', () => {
    const m = (id: string, issueType?: string) => mapCategory({ rule: { id: 'X', description: '', category: { id, name: '' }, issueType } })
    expect(m('TYPOS', 'misspelling')).toBe('spelling')
    expect(m('PUNCTUATION')).toBe('punctuation')
    expect(m('REDUNDANCY')).toBe('style')
    expect(m('GRAMMAR', 'grammar')).toBe('grammar')
  })

  it('limpa mensagens e títulos', () => {
    expect(cleanMessage('Use <suggestion>há</suggestion>  aqui.')).toBe('Use “há” aqui.')
    expect(cleanTitle('🇧🇷 Gramática geral.')).toBe('Gramática geral')
  })
})

describe('texto', () => {
  it('segmenta frases respeitando abreviações', () => {
    const s = splitSentences('O Sr. Silva chegou. Depois saiu! E então?', new Set(['sr']))
    expect(s.map(x => x.text)).toEqual(['O Sr. Silva chegou.', 'Depois saiu!', 'E então?'])
  })

  it('conta sílabas', () => {
    expect(romanceSyllables('computador')).toBe(4)
    expect(romanceSyllables('saúde')).toBe(3)
    expect(romanceSyllables('queijo')).toBe(2)
    expect(englishSyllables('beautiful')).toBe(3)
  })
})

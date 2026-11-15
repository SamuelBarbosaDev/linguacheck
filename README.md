# LinguaCheck

Corretor ortográfico, gramatical, de pontuação e de estilo para **português** (Brasil e Portugal), **inglês** (EUA e Reino Unido) e **espanhol** (Espanha, América Latina e Rio da Prata). É um site estático em Nuxt, feito para o GitHub Pages.

## Funcionalidades

- Editor com os erros sublinhados por categoria (ortografia, gramática, pontuação e estilo).
- Explicação de cada problema, sugestões de correção, aplicar uma correção, ignorar, adicionar ao dicionário pessoal e **corrigir tudo** de uma vez.
- Desfazer e refazer (Ctrl+Z / Ctrl+Y), copiar, limpar e comparar **original × revisado**, com diff por palavra e prévia antes de aplicar tudo.
- Detecção automática do idioma **e da variante regional**, ou escolha manual.
- Resumo por categoria, que também serve de filtro, e estatísticas do texto: palavras, frases, tempo de leitura e índice de legibilidade próprio de cada idioma.
- Configurações:
  - mecanismo **Completo** ou **Somente local** (privado e offline);
  - registro do texto (formal, neutro ou informal);
  - modo rigoroso;
  - verificação enquanto digita;
  - variantes preferidas;
  - tema claro, escuro ou do sistema;
  - servidor LanguageTool próprio.
- Pensado primeiro para o celular: sugestões em *bottom sheet*, barra de ações fixa e o teclado nativo preservado. No desktop, a lista de sugestões fica numa barra lateral.
- Acessibilidade: `textarea` nativo, região *live* que anuncia os resultados, atalhos de teclado, foco visível e `prefers-reduced-motion`.

## Decisões técnicas

### Como corrigir em um site estático?

| Abordagem | Vantagens | Limitações | Custo |
|---|---|---|---|
| **API pública do LanguageTool** | Milhares de regras por idioma e variante, com análise contextual. Não exige chave e aceita CORS. | Precisa de rede. Limites: 20 req/min, 20 KB por requisição e 75 KB/min. O texto sai do navegador. | Gratuito |
| LanguageTool Premium / API paga | Mais regras e limites maiores | Exige chave secreta, que **não pode** ficar num site estático (precisaria de um *proxy* no servidor) | Pago |
| LanguageTool próprio (Docker) | Sem limites e privado | Exige um servidor | Infraestrutura |
| Hunspell no navegador (WASM) | Ortografia real com dicionários de cada variante, privada e offline | Só cobre ortografia | Gratuito |
| `nspell` (JS puro) | Simples | **Não carrega o dicionário pt-BR**: estoura o limite de propriedades ao expandir os afixos (testado) | — |
| Regras próprias | Rodam no navegador, são específicas de cada idioma e explicáveis | Sem análise sintática completa | Desenvolvimento |

**Escolha: arquitetura híbrida.**

1. **LanguageTool**, pela API pública, cuida da revisão profunda.
2. **Mecanismo local** num Web Worker:
   - **Hunspell compilado para WebAssembly** ([`hunspell-asm`](https://github.com/kwonoj/hunspell-asm)) com o dicionário de cada variante;
   - um conjunto de **regras próprias por idioma** (59 em português, 40 em inglês e 39 em espanhol, contando as regras comuns).

As regras locais aparecem na hora. O LanguageTool refina o resultado em seguida, e as análises que ele não faz são somadas: variante regional, repetição próxima, frases longas, gerundismo, voseo e outras.

Se o LanguageTool falhar (sem rede, limite atingido ou texto acima de 20 KB), a revisão local continua sozinha. O endpoint pode apontar para um servidor próprio, sem limites. **Nenhuma chave de API fica no frontend.**

### Regras por idioma (exemplos)

- **Português**:
  - crase (horas, locuções, antes de pronome ou infinitivo);
  - mas/mais, mal/mau, há/a, por que/porquê;
  - haver e fazer impessoais;
  - concordância verbal com pronomes (`eles tem` → `têm`);
  - concordância nominal confirmada pelo dicionário (`os menino`);
  - voz passiva sintética;
  - regência (assistir a, chegar a, preferir);
  - gerundismo e redundâncias;
  - BR × PT: vocabulário e “estar a + infinitivo” × gerúndio.
- **Inglês**:
  - a/an pelo som;
  - your/you're, its/it's, then/than, there/their;
  - *could of*;
  - concordância (`he don't`, `you was`);
  - fewer/less;
  - prolixidade;
  - vocabulário US × UK. A ortografia US × UK fica com os dicionários.
- **Espanhol**:
  - ¿ ¡ e tildes diacríticas;
  - haber impersonal;
  - dequeísmo e queísmo;
  - a/ha + particípio;
  - *el agua*;
  - concordância;
  - léxico Espanha × América;
  - voseo (aceito em es-AR, sinalizado nas demais variantes).

As regras ambíguas são calibradas contra falsos positivos e têm testes negativos. Por exemplo: “É difícil para mim entender”, “Eu os vi” e “If he were”.

## Estrutura

```
app/
  engine/                  # motor de revisão — independe de Vue/Nuxt
    types.ts               # contratos (Issue, CheckEngine, CheckOptions…)
    checker.ts             # orquestra os mecanismos e emite resultados progressivos
    merge.ts, edit.ts      # mesclagem, reposicionamento de destaques, aplicar correções
    detect.ts              # detecção de idioma e variante
    engines/
      languagetool/        # cliente da API (limites, cache, mapeamento de categorias)
      local/               # Web Worker + Hunspell (WASM) + execução das regras
    rules/                 # infraestrutura de regras + regras comuns
    languages/{pt,en,es}/  # regras, léxicos e mensagens de cada idioma
    text/                  # tokenização, frases, legibilidade, estatísticas
  composables/             # estado da interface (useReview, useSettings, useHistory…)
  components/              # editor, lista de sugestões, diálogos, UI base
  pages/                   # / (revisor) e /sobre (como funciona, privacidade)
scripts/copy-dictionaries.mjs  # copia os dicionários Hunspell para public/
tests/                     # Vitest: regras (com Hunspell real), motor, detecção
```

## Desenvolvimento

Requer Node.js 20.19 ou mais recente.

```bash
npm install          # também gera os tipos do Nuxt e copia os dicionários
npm run dev          # http://localhost:3000
npm test             # testes de unidade
npm run typecheck
npm run generate     # site estático em .output/public
```

## Deploy no GitHub Pages

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) testa, gera e publica o site a cada push na `main`.

1. Em **Settings → Pages**, escolha **Source: GitHub Actions**.
2. Faça push na `main`. O caminho base vem do nome do repositório (`NUXT_APP_BASE_URL`). A URL pública usada no link canônico e no sitemap vem de `NUXT_PUBLIC_SITE_URL` (variável de repositório `SITE_URL`; padrão: https://samuelevangelista.com.br/linguacheck). Se mudar o domínio, atualize também `public/robots.txt` e `public/sitemap.xml`.

Publicado em: **https://samuelevangelista.com.br/linguacheck/**

## Adicionar um idioma

1. Crie `app/engine/languages/<código>/index.ts` exportando um `LanguageDefinition`, com variantes, mensagens, regras, sílabas e legibilidade.
2. Registre o idioma em `app/engine/languages/index.ts`.
3. Inclua o pacote `dictionary-<código>` em `scripts/copy-dictionaries.mjs`.
4. Adicione palavras indicativas em `app/engine/detect.ts`.
5. Escreva os testes em `tests/rules.test.ts`.

## Dependências externas e privacidade

- **LanguageTool** (`api.languagetool.org`): usado só no modo Completo. O texto vai por HTTPS, sem cookies. Limites e política do serviço: <https://languagetool.org/http-api/> e <https://languagetool.org/legal/privacy>.
- Os dicionários e o Hunspell são servidos pelo próprio site. Nada mais é carregado de terceiros: a fonte Inter vai no pacote do site, e não há rastreadores.
- Preferências, rascunho e dicionário pessoal ficam no `localStorage` do navegador.

## Licenças

- Código: veja o repositório.
- Dicionários: VERO pt-BR (LGPL/MPL), pt-PT (GPL/LGPL/MPL), SCOWL (MIT/BSD) e RLA-ES (GPL/LGPL/MPL), via [wooorm/dictionaries](https://github.com/wooorm/dictionaries). As licenças são copiadas junto com os arquivos.
- `hunspell-asm`: MIT. Ícones baseados em Lucide (ISC). Fonte Inter (OFL).

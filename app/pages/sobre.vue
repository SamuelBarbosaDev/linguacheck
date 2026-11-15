<script setup lang="ts">
import { LANGUAGE_LIST } from '~/engine/languages'

const config = useRuntimeConfig()
const description = 'Como o LinguaCheck revisa textos: mecanismos de correção, idiomas e variantes, privacidade, limitações e dependências externas.'

useSeoMeta({
  title: 'Como funciona — LinguaCheck',
  description,
  ogTitle: 'Como funciona o LinguaCheck',
  ogDescription: description,
  ogType: 'article',
  ogUrl: `${config.public.siteUrl}/sobre`,
})
useHead({ link: [{ rel: 'canonical', href: `${config.public.siteUrl}/sobre` }] })

const ruleCount = (code: string) => LANGUAGE_LIST.find(l => l.code === code)!.rules.length

const shortcuts = [
  ['Ctrl + Z', 'Desfazer'],
  ['Ctrl + Y  ou  Ctrl + Shift + Z', 'Refazer'],
  ['Ctrl + Enter', 'Verificar agora'],
  ['Alt + ↓ / Alt + ↑', 'Próximo / anterior problema'],
  ['Esc', 'Fechar a sugestão aberta'],
]
</script>

<template>
  <div class="page">
    <AppHeader minimal />
    <main id="conteudo" class="container doc">
      <header class="doc__hero">
        <p class="doc__eyebrow">
          Como funciona
        </p>
        <h1>Revisão textual no navegador, com transparência</h1>
        <p class="doc__lead">
          O LinguaCheck é um site estático: não há servidor próprio guardando seus textos. A revisão combina
          um serviço especializado (LanguageTool) com um mecanismo que roda inteiramente no seu navegador.
        </p>
      </header>

      <section class="doc__section">
        <h2>Os dois mecanismos de revisão</h2>
        <div class="engines">
          <article class="card engine">
            <AppIcon name="cloud" :size="22" class="engine__icon" />
            <h3>LanguageTool (remoto)</h3>
            <p>
              Mecanismo de código aberto com milhares de regras gramaticais, de concordância, regência, pontuação e
              estilo para cada idioma, além de análise contextual (palavras confundíveis, homófonos, ambiguidade).
              O site usa a <a href="https://languagetool.org/http-api/" target="_blank" rel="noopener noreferrer">API HTTP pública e gratuita</a>, que dispensa chave de acesso — nenhuma credencial fica exposta no site.
            </p>
            <ul>
              <li>Limites do plano gratuito: 20 verificações por minuto e textos de até 20 KB por verificação. O LinguaCheck respeita esses limites e guarda resultados em cache.</li>
              <li>Pode ser trocado por um servidor LanguageTool próprio (Configurações → Avançado), sem limites.</li>
            </ul>
          </article>
          <article class="card engine">
            <AppIcon name="cpu" :size="22" class="engine__icon" />
            <h3>Mecanismo local (no navegador)</h3>
            <p>
              Roda em um <em>Web Worker</em>, sem enviar nada pela rede. Usa o <strong>Hunspell</strong> — o mesmo
              corretor do LibreOffice e do Firefox — compilado para WebAssembly, com dicionários específicos de cada variante,
              e um conjunto próprio de regras escritas para cada idioma:
            </p>
            <ul>
              <li><strong>Português:</strong> {{ ruleCount('pt') }} regras — crase, mas/mais, mal/mau, há/a, haver e fazer impessoais, concordância verbal e nominal, regência, gerundismo, redundâncias e vocabulário BR × PT.</li>
              <li><strong>Inglês:</strong> {{ ruleCount('en') }} regras — a/an, your/you're, its/it's, then/than, could of, concordância sujeito–verbo, fewer/less, prolixidade e vocabulário US × UK.</li>
              <li><strong>Espanhol:</strong> {{ ruleCount('es') }} regras — ¿ ¡, tildes diacríticas, haber impersonal, dequeísmo/queísmo, a/ha, el agua, concordância, léxico regional e voseo.</li>
              <li>Comuns: espaçamento, pontuação, maiúsculas, palavras repetidas, parênteses e aspas sem par, frases longas e legibilidade.</li>
            </ul>
          </article>
        </div>
        <p>
          No modo <strong>Completo</strong> (padrão), os dois trabalham juntos: as regras locais aparecem de imediato,
          o LanguageTool refina o resultado em seguida, e as análises locais que ele não faz (variante regional,
          repetição de palavras, frases longas, gerundismo…) são somadas. Se o LanguageTool estiver indisponível —
          sem internet, limite atingido ou texto longo — a revisão local continua funcionando automaticamente.
        </p>
      </section>

      <section class="doc__section">
        <h2>Idiomas e variantes</h2>
        <div class="variants">
          <div v-for="lang in LANGUAGE_LIST" :key="lang.code" class="card variant">
            <h3>{{ lang.label }}</h3>
            <ul>
              <li v-for="v in lang.variants" :key="v.code">
                {{ v.label }} <code>{{ v.code }}</code>
              </li>
            </ul>
          </div>
        </div>
        <p>
          A variante muda a ortografia aceita (ex.: <em>recepção</em> × <em>receção</em>, <em>color</em> × <em>colour</em>),
          o vocabulário sugerido (<em>ônibus</em> × <em>autocarro</em>, <em>ordenador</em> × <em>computadora</em>) e regras
          específicas (gerúndio × “estar a + infinitivo”, voseo). Na detecção automática, o idioma é identificado pelas
          palavras funcionais do texto e a variante, por marcas regionais; quando não há marcas claras, vale a variante
          preferida definida nas configurações.
        </p>
      </section>

      <section id="privacidade" class="doc__section">
        <h2>Privacidade</h2>
        <ul class="checks">
          <li><AppIcon name="shield" :size="18" /> No modo <strong>Somente local</strong>, o texto nunca sai do seu dispositivo.</li>
          <li><AppIcon name="cloud" :size="18" /> No modo <strong>Completo</strong>, o texto é enviado por HTTPS ao servidor do LanguageTool (LanguageTooler GmbH, Alemanha), sem cookies nem identificação. Consulte a <a href="https://languagetool.org/legal/privacy" target="_blank" rel="noopener noreferrer">política de privacidade do LanguageTool</a>.</li>
          <li><AppIcon name="file-text" :size="18" /> Rascunho, preferências e dicionário pessoal ficam apenas no <em>localStorage</em> deste navegador (é possível desativar o rascunho).</li>
          <li><AppIcon name="info" :size="18" /> Não há rastreadores, anúncios nem análise de uso.</li>
        </ul>
        <p class="note">
          Para textos confidenciais, use o modo Somente local ou um servidor LanguageTool próprio.
        </p>
      </section>

      <section class="doc__section">
        <h2>Limitações conhecidas</h2>
        <ul>
          <li>O mecanismo local detecta padrões frequentes com alta precisão, mas não faz análise sintática completa; o LanguageTool cobre muito mais casos.</li>
          <li>Nomes próprios desconhecidos no meio da frase não são marcados pelo dicionário local (para evitar alarmes falsos).</li>
          <li>Os índices de legibilidade (Flesch adaptado, Szigriszt-Pazos, Flesch Reading Ease) são estimativas baseadas em contagem heurística de sílabas.</li>
          <li>Na primeira visita, o dicionário da variante escolhida é baixado (de 0,5 MB a 5 MB, comprimido pelo servidor); depois fica em cache.</li>
          <li>Limite de 50 mil caracteres por texto; acima de 20 KB, o LanguageTool público não é usado.</li>
        </ul>
      </section>

      <section class="doc__section">
        <h2>Atalhos de teclado</h2>
        <dl class="shortcuts">
          <template v-for="[key, action] in shortcuts" :key="key">
            <dt><kbd>{{ key }}</kbd></dt>
            <dd>{{ action }}</dd>
          </template>
        </dl>
      </section>

      <section class="doc__section">
        <h2>Créditos e licenças</h2>
        <ul>
          <li><a href="https://languagetool.org" target="_blank" rel="noopener noreferrer">LanguageTool</a> — API pública (LGPL 2.1).</li>
          <li><a href="https://hunspell.github.io" target="_blank" rel="noopener noreferrer">Hunspell</a> via <a href="https://github.com/kwonoj/hunspell-asm" target="_blank" rel="noopener noreferrer">hunspell-asm</a> (MIT).</li>
          <li>Dicionários: VERO pt-BR (LGPL/MPL), pt-PT (GPL/LGPL/MPL), SCOWL en-US/en-GB (MIT/BSD), RLA-ES es e es-AR (GPL/LGPL/MPL), distribuídos pelo projeto <a href="https://github.com/wooorm/dictionaries" target="_blank" rel="noopener noreferrer">wooorm/dictionaries</a>. As licenças acompanham os arquivos em <code>/dictionaries</code>.</li>
          <li>Interface feita com <a href="https://nuxt.com" target="_blank" rel="noopener noreferrer">Nuxt</a> e <a href="https://vuejs.org" target="_blank" rel="noopener noreferrer">Vue</a>; fonte Inter (OFL); ícones baseados em Lucide (ISC).</li>
        </ul>
        <NuxtLink to="/" class="btn btn--primary doc__cta">
          Começar a revisar <AppIcon name="arrow-right" :size="18" />
        </NuxtLink>
      </section>
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.doc {
  max-width: 880px;
  padding-top: 32px;
}

.doc__hero h1 {
  font-size: 28px;
  line-height: 1.15;
  letter-spacing: -0.03em;
  font-weight: 750;
}

.doc__eyebrow {
  margin-bottom: 8px;
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.doc__lead {
  margin-top: 12px;
  font-size: 16.5px;
  color: var(--text-2);
  line-height: 1.6;
}

.doc__section {
  margin-top: 40px;
  scroll-margin-top: calc(var(--header-h) + 16px);
}

.doc__section h2 {
  margin-bottom: 14px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.doc__section p,
.doc__section li {
  color: var(--text-2);
  line-height: 1.65;
}

.doc__section > p + p {
  margin-top: 12px;
}

.doc__section > ul {
  display: grid;
  gap: 6px;
  padding-left: 20px;
}

.engines,
.variants {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
}

.engine,
.variant {
  padding: 18px;
}

.engine__icon {
  color: var(--primary);
  margin-bottom: 8px;
}

.engine h3,
.variant h3 {
  font-size: 16px;
  font-weight: 650;
  margin-bottom: 6px;
}

.engine p,
.engine li,
.variant li {
  font-size: 14.5px;
}

.engine ul,
.variant ul {
  display: grid;
  gap: 6px;
  margin: 10px 0 0;
  padding-left: 18px;
}

.variant ul {
  padding-left: 0;
  list-style: none;
}

code,
kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--surface-3);
  color: var(--text-2);
}

kbd {
  border: 1px solid var(--border-strong);
  border-bottom-width: 2px;
  white-space: pre;
}

.checks {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.checks li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.checks :deep(.icon) {
  margin-top: 4px;
  color: var(--primary);
}

.note {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--primary-soft);
  color: var(--text) !important;
  font-size: 14.5px;
}

.shortcuts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px 16px;
  margin: 0;
  align-items: center;
}

.shortcuts dd {
  margin: 0;
  color: var(--text-2);
}

.doc__cta {
  margin-top: 24px;
}

@media (min-width: 768px) {
  .doc {
    padding-top: 48px;
  }

  .doc__hero h1 {
    font-size: 38px;
  }

  .engines {
    grid-template-columns: 1fr 1fr;
  }

  .variants {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>

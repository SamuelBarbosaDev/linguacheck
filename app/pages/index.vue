<script setup lang="ts">
import { MAX_CHARS, ReviewKey, createReview } from '~/composables/useReview'
import { SAMPLES } from '~/utils/samples'

const review = createReview()
provide(ReviewKey, review)

const settingsOpen = ref(false)
const compareOpen = ref(false)
const editor = ref<{ focus: () => void }>()

const nf = new Intl.NumberFormat('pt-BR')

function loadSample(sample: (typeof SAMPLES)[number]) {
  if (review.settings.value.language !== 'auto') review.setLanguage(sample.variant)
  review.setText(sample.text, { start: 0, end: 0 }, false)
}

const counterTone = computed(() => {
  const n = review.text.value.length
  if (n > MAX_CHARS) return 'error'
  if (n > MAX_CHARS * 0.9) return 'warn'
  return ''
})

const engineNote = computed(() => {
  if (review.settings.value.engine === 'local') return 'Revisão 100% local — o texto não sai do seu navegador.'
  return 'O texto é analisado pelo LanguageTool e por regras locais.'
})

const config = useRuntimeConfig()
const description = 'Corretor ortográfico, gramatical e de estilo gratuito para português (Brasil e Portugal), inglês (EUA e Reino Unido) e espanhol. Destaque de erros, explicações e correção em um clique.'

useSeoMeta({
  title: 'LinguaCheck — Corretor ortográfico e gramatical em português, inglês e espanhol',
  description,
  ogTitle: 'LinguaCheck — Corretor ortográfico e gramatical',
  ogDescription: description,
  ogType: 'website',
  ogUrl: `${config.public.siteUrl}/`,
  ogLocale: 'pt_BR',
  twitterCard: 'summary',
})

useHead({
  link: [{ rel: 'canonical', href: `${config.public.siteUrl}/` }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      'name': 'LinguaCheck',
      'url': `${config.public.siteUrl}/`,
      'applicationCategory': 'UtilitiesApplication',
      'operatingSystem': 'Any',
      'inLanguage': ['pt-BR', 'pt-PT', 'en-US', 'en-GB', 'es'],
      'description': description,
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'BRL' },
    }),
  }],
})
</script>

<template>
  <div class="page">
    <AppHeader>
      <LanguagePicker />
      <button type="button" class="btn btn--ghost btn--icon" aria-label="Configurações" title="Configurações" @click="settingsOpen = true">
        <AppIcon name="settings" />
      </button>
    </AppHeader>

    <main id="conteudo" class="container main">
      <div class="intro">
        <h1 class="intro__title">
          Revise seu texto com clareza
        </h1>
        <p class="intro__text">
          Ortografia, gramática, pontuação e estilo em português, inglês e espanhol.
        </p>
      </div>

      <div class="layout">
        <section class="workspace" aria-label="Editor">
          <div class="card editor-card">
            <TextEditor ref="editor" />

            <div v-if="review.isEmpty.value" class="samples">
              <span class="samples__label">Experimente um exemplo:</span>
              <button v-for="s in SAMPLES" :key="s.variant" type="button" class="btn btn--sm btn--soft" @click="loadSample(s)">
                {{ s.label }}
              </button>
            </div>

            <EditorToolbar @compare="compareOpen = true" />
          </div>

          <div v-if="review.lastError.value" class="alert alert--error" role="alert">
            <AppIcon name="alert" :size="18" />
            <span>{{ review.lastError.value }}</span>
            <button v-if="!review.tooLong.value" type="button" class="btn btn--sm" @click="review.runCheck()">
              Tentar novamente
            </button>
          </div>

          <div class="meta">
            <span class="meta__counter" :class="counterTone ? `meta__counter--${counterTone}` : ''">
              {{ nf.format(review.text.value.length) }} / {{ nf.format(MAX_CHARS) }} caracteres
            </span>
            <span class="meta__note">
              <AppIcon name="shield" :size="14" class="meta__icon" />
              <span>{{ engineNote }} <NuxtLink to="/sobre#privacidade">Saiba mais</NuxtLink></span>
            </span>
          </div>
        </section>

        <aside class="sidebar" aria-label="Resultado da revisão">
          <div class="card panel">
            <AnalysisSummary />
          </div>
          <div class="panel panel--list">
            <IssueList />
          </div>
          <div class="card panel">
            <TextStats />
          </div>
        </aside>
      </div>
    </main>

    <AppFooter />

    <SettingsDialog v-model:open="settingsOpen" />
    <CompareDialog v-model:open="compareOpen" />

    <div class="sr-only" aria-live="polite" aria-atomic="true">
      {{ review.announcement.value }}
    </div>
  </div>
</template>

<style scoped>
.main {
  padding-top: 16px;
}

.intro {
  margin-bottom: 14px;
}

.intro__title {
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.intro__text {
  margin-top: 4px;
  color: var(--muted);
  font-size: 14.5px;
}

.layout {
  display: grid;
  gap: 16px;
}

.workspace {
  min-width: 0;
}

.editor-card {
  position: relative;
  display: flex;
  flex-direction: column;
}

.editor-card :deep(.toolbar) {
  position: sticky;
  bottom: 0;
  z-index: 5;
}

.samples {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 0 18px 16px;
}

.samples__label {
  font-size: 13px;
  color: var(--muted);
  margin-right: 2px;
}

.alert {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 14px;
}

.alert span {
  flex: 1;
}

.alert--error {
  background: var(--danger-soft);
  color: var(--danger);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 16px;
  margin-top: 10px;
  padding: 0 4px;
  font-size: 12.5px;
  color: var(--muted);
}

.meta__counter {
  font-variant-numeric: tabular-nums;
}

.meta__counter--warn {
  color: var(--warning);
}

.meta__counter--error {
  color: var(--danger);
  font-weight: 600;
}

.meta__note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.meta__icon {
  margin-top: 2px;
}

.sidebar {
  display: grid;
  gap: 16px;
  align-content: start;
  min-width: 0;
}

.panel {
  padding: 16px;
}

.panel--list {
  padding: 0;
}

@media (min-width: 768px) {
  .main {
    padding-top: 24px;
  }

  .intro__title {
    font-size: 26px;
  }

  .samples {
    padding: 0 32px 20px;
  }
}

@media (min-width: 1024px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 380px;
    gap: 24px;
    align-items: start;
  }

  .sidebar {
    position: sticky;
    top: calc(var(--header-h) + 16px);
    max-height: calc(100dvh - var(--header-h) - 32px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 2px 6px 16px 2px;
    margin: -2px -6px 0 -2px;
    scrollbar-width: thin;
  }
}

@media (min-width: 1280px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 400px;
  }
}
</style>

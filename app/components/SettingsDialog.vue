<script setup lang="ts">
import type { EngineMode } from '~/engine/checker'
import { LANGUAGE_LIST } from '~/engine/languages'
import type { Register } from '~/engine/types'
import type { Theme } from '~/composables/useSettings'

const open = defineModel<boolean>('open', { required: true })
const { settings, addPersonalWord, removePersonalWord, reset, languageToolUrl } = useSettings()
const toast = useToast()
const config = useRuntimeConfig()

const engines: { value: EngineMode, title: string, text: string, icon: 'cloud' | 'cpu' }[] = [
  { value: 'hybrid', title: 'Completo', text: 'LanguageTool + regras locais. Mais preciso; o texto é enviado ao servidor do LanguageTool.', icon: 'cloud' },
  { value: 'local', title: 'Somente local', text: 'Nada sai do seu navegador e funciona offline. Ortografia e regras essenciais.', icon: 'cpu' },
]

const registers: { value: Register, label: string }[] = [
  { value: 'formal', label: 'Formal' },
  { value: 'neutral', label: 'Neutro' },
  { value: 'informal', label: 'Informal' },
]

const themes: { value: Theme, label: string, icon: string }[] = [
  { value: 'system', label: 'Sistema', icon: 'monitor' },
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Escuro', icon: 'moon' },
]

const registerHint = computed(() => ({
  formal: 'Sinaliza coloquialismos (“pra”, “tá”, “gonna”) e regência informal.',
  neutral: 'Sinaliza abreviações de internet (“vc”, “pq”, “u”).',
  informal: 'Aceita linguagem coloquial e abreviações.',
}[settings.value.register]))

// ── Servidor LanguageTool ──
const serverDraft = ref(settings.value.languageToolUrl)
const testing = ref(false)
watch(open, (v) => {
  if (v) serverDraft.value = settings.value.languageToolUrl
})

function validUrl(value: string) {
  if (!value) return true
  try {
    const u = new URL(value)
    return u.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname)
  }
  catch {
    return false
  }
}

const serverError = computed(() => (validUrl(serverDraft.value.trim()) ? '' : 'Use um endereço https:// (ou http://localhost).'))

async function testServer() {
  const url = (serverDraft.value.trim() || config.public.languageToolUrl).replace(/\/+$/, '')
  if (!validUrl(serverDraft.value.trim())) return
  testing.value = true
  try {
    const res = await fetch(`${url}/languages`, { credentials: 'omit' })
    if (!res.ok) throw new Error(String(res.status))
    const list = await res.json() as unknown[]
    toast.show(`Conexão OK: ${list.length} idiomas disponíveis.`, { tone: 'success' })
  }
  catch {
    toast.show('Não foi possível conectar a esse servidor (verifique o endereço e o CORS).', { tone: 'error' })
  }
  finally {
    testing.value = false
  }
}

function saveServer() {
  if (serverError.value) return
  settings.value.languageToolUrl = serverDraft.value.trim().replace(/\/+$/, '')
  toast.show('Servidor salvo.', { tone: 'success' })
}

// ── Dicionário pessoal ──
const newWord = ref('')
function addWord() {
  const w = newWord.value.trim()
  if (!w) return
  if (!/^[\p{L}\p{M}'’-]+$/u.test(w)) {
    toast.show('Digite uma única palavra (letras, hífen ou apóstrofo).', { tone: 'error' })
    return
  }
  addPersonalWord(w)
  newWord.value = ''
}

function onReset() {
  reset()
  serverDraft.value = ''
  toast.show('Preferências restauradas (o dicionário pessoal foi mantido).')
}
</script>

<template>
  <BaseDialog v-model:open="open" title="Configurações" description="Preferências salvas apenas neste navegador.">
    <div class="settings">
      <section class="group">
        <h3 class="group__title">
          Mecanismo de revisão
        </h3>
        <div class="engines" role="radiogroup" aria-label="Mecanismo de revisão">
          <button
            v-for="e in engines"
            :key="e.value"
            type="button"
            role="radio"
            class="engine"
            :aria-checked="settings.engine === e.value"
            @click="settings.engine = e.value"
          >
            <AppIcon :name="e.icon" :size="20" class="engine__icon" />
            <span class="engine__title">{{ e.title }}</span>
            <span class="engine__text">{{ e.text }}</span>
          </button>
        </div>
      </section>

      <section class="group">
        <h3 class="group__title">
          Estilo da revisão
        </h3>
        <div class="field">
          <span class="field__label">Registro do texto</span>
          <SegmentedControl v-model="settings.register" :options="registers" label="Registro do texto" />
          <span class="field__hint">{{ registerHint }}</span>
        </div>
        <SwitchField v-model="settings.strict" label="Modo rigoroso" description="Ativa regras de estilo mais exigentes (frases mais curtas, travessões, tipografia)." />
        <SwitchField v-model="settings.autoCheck" label="Verificar enquanto digito" description="Desative para verificar só quando clicar em “Verificar”." />
      </section>

      <section class="group">
        <h3 class="group__title">
          Variantes na detecção automática
        </h3>
        <p class="group__desc">
          Quando o texto não tiver marcas regionais claras, estas variantes serão usadas.
        </p>
        <div class="variants">
          <label v-for="lang in LANGUAGE_LIST" :key="lang.code" class="field">
            <span class="field__label">{{ lang.label }}</span>
            <select v-model="settings.preferredVariants[lang.code]" class="input">
              <option v-for="v in lang.variants" :key="v.code" :value="v.code">{{ v.label }}</option>
            </select>
          </label>
        </div>
      </section>

      <section class="group">
        <h3 class="group__title">
          Dicionário pessoal
        </h3>
        <form class="dict-add" @submit.prevent="addWord">
          <label class="sr-only" for="new-word">Nova palavra</label>
          <input id="new-word" v-model="newWord" class="input" placeholder="Adicionar palavra…" autocomplete="off" spellcheck="false">
          <button type="submit" class="btn btn--soft" :disabled="!newWord.trim()">
            <AppIcon name="plus" :size="16" /> Adicionar
          </button>
        </form>
        <ul v-if="settings.personalWords.length" class="dict">
          <li v-for="w in settings.personalWords" :key="w" class="dict__word">
            {{ w }}
            <button type="button" class="dict__remove" :aria-label="`Remover ${w}`" @click="removePersonalWord(w)">
              <AppIcon name="x" :size="14" />
            </button>
          </li>
        </ul>
        <p v-else class="group__desc">
          Palavras adicionadas aqui nunca serão marcadas como erro.
        </p>
      </section>

      <section class="group">
        <h3 class="group__title">
          Aparência e privacidade
        </h3>
        <SegmentedControl v-model="settings.theme" :options="themes" label="Tema" />
        <SwitchField v-model="settings.saveDraft" label="Guardar o texto neste navegador" description="O rascunho fica salvo localmente para você continuar depois." />
      </section>

      <details class="group advanced">
        <summary class="group__title">
          Avançado: servidor LanguageTool próprio
        </summary>
        <p class="group__desc">
          Deixe em branco para usar o servidor público gratuito ({{ config.public.languageToolUrl }}). Você pode apontar para um servidor próprio — por exemplo, <code>docker run -p 8010:8010 erikvl87/languagetool</code> e <code>http://localhost:8010/v2</code>.
        </p>
        <div class="field">
          <label class="field__label" for="lt-url">Endereço da API (v2)</label>
          <input id="lt-url" v-model="serverDraft" class="input" type="url" inputmode="url" placeholder="https://seu-servidor/v2" autocomplete="off" spellcheck="false">
          <span v-if="serverError" class="field__hint field__hint--error">{{ serverError }}</span>
          <span v-else class="field__hint">Em uso: {{ languageToolUrl }}</span>
        </div>
        <div class="row">
          <button type="button" class="btn btn--sm" :disabled="testing || !!serverError" @click="testServer">
            <span v-if="testing" class="spinner" /> Testar conexão
          </button>
          <button type="button" class="btn btn--sm btn--primary" :disabled="!!serverError || serverDraft.trim() === settings.languageToolUrl" @click="saveServer">
            Salvar servidor
          </button>
        </div>
      </details>
    </div>

    <template #footer>
      <button type="button" class="btn btn--ghost" @click="onReset">
        Restaurar padrões
      </button>
      <button type="button" class="btn btn--primary" @click="open = false">
        Concluído
      </button>
    </template>
  </BaseDialog>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 22px;
}

.group {
  display: grid;
  gap: 12px;
}

.group__title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.group__desc {
  font-size: 13px;
  color: var(--muted);
}

.group__desc code {
  font-size: 12px;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--surface-3);
}

.engines {
  display: grid;
  gap: 8px;
}

.engine {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  text-align: left;
  transition: border-color 0.15s, background-color 0.15s;
}

.engine[aria-checked="true"] {
  border-color: var(--primary);
  background: var(--primary-soft);
  box-shadow: 0 0 0 1px var(--primary) inset;
}

.engine__icon {
  grid-row: span 2;
  margin-top: 2px;
  color: var(--primary);
}

.engine__title {
  font-weight: 650;
}

.engine__text {
  font-size: 13px;
  color: var(--text-2);
}

.variants {
  display: grid;
  gap: 10px;
}

.dict-add {
  display: flex;
  gap: 8px;
}

.dict {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 160px;
  overflow: auto;
}

.dict__word {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 4px 4px 10px;
  border-radius: 8px;
  background: var(--surface-3);
  font-size: 13.5px;
}

.dict__remove {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
}

.dict__remove:hover {
  background: var(--border);
  color: var(--danger);
}

.advanced summary {
  cursor: pointer;
  list-style-position: outside;
}

.field__hint--error {
  color: var(--danger);
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (min-width: 640px) {
  .engines,
  .variants {
    grid-template-columns: repeat(2, 1fr);
  }

  .variants {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>

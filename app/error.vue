<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({ title: notFound.value ? 'Página não encontrada — LinguaCheck' : 'Erro — LinguaCheck', robots: 'noindex' })
</script>

<template>
  <div>
    <AppHeader minimal />
    <main id="conteudo" class="container err">
      <p class="err__code">
        {{ error.statusCode }}
      </p>
      <h1>{{ notFound ? 'Página não encontrada' : 'Algo deu errado' }}</h1>
      <p class="err__text">
        {{ notFound ? 'O endereço acessado não existe.' : 'Ocorreu um erro inesperado. Tente recarregar a página.' }}
      </p>
      <button type="button" class="btn btn--primary" @click="clearError({ redirect: '/' })">
        Voltar ao revisor
      </button>
    </main>
  </div>
</template>

<style scoped>
.err {
  display: grid;
  justify-items: start;
  gap: 12px;
  max-width: 640px;
  padding-top: 64px;
}

.err__code {
  font-size: 56px;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
}

.err h1 {
  font-size: 26px;
  letter-spacing: -0.02em;
}

.err__text {
  color: var(--muted);
}
</style>

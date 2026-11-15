<script setup lang="ts">
const { settings, loaded } = useSettings()

// Aplica o tema escolhido (o script no <head> evita o "flash" no carregamento).
watch(() => settings.value.theme, (theme) => {
  if (!import.meta.client || !loaded.value) return
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme
})
watch(loaded, () => {
  const theme = settings.value.theme
  if (theme !== 'system') document.documentElement.dataset.theme = theme
})

useHead({
  script: [{
    key: 'theme',
    tagPosition: 'head',
    innerHTML: 'try{var s=JSON.parse(localStorage.getItem("linguacheck:settings")||"{}");if(s.theme==="light"||s.theme==="dark")document.documentElement.dataset.theme=s.theme}catch(e){}',
  }],
})
</script>

<template>
  <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
  <NuxtPage />
  <ToastHost />
</template>

<style>
.skip-link {
  position: absolute;
  left: 12px;
  top: -48px;
  z-index: 200;
  padding: 8px 14px;
  border-radius: 8px;
  background: var(--primary);
  color: var(--on-primary);
  font-weight: 600;
  text-decoration: none;
  transition: top 0.15s;
}

.skip-link:focus {
  top: 12px;
}
</style>

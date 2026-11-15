<script setup lang="ts">
defineProps<{ minimal?: boolean }>()
</script>

<template>
  <header class="header">
    <div class="container header__inner">
      <NuxtLink to="/" class="header__brand" aria-label="LinguaCheck — página inicial">
        <AppLogo />
      </NuxtLink>
      <nav class="header__actions" aria-label="Principal">
        <slot />
        <NuxtLink v-if="minimal" to="/" class="btn btn--primary btn--sm">
          Abrir o revisor
        </NuxtLink>
        <NuxtLink v-else to="/sobre" class="btn btn--ghost header__about">
          Como funciona
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--header-h);
  background: color-mix(in srgb, var(--bg) 85%, transparent);
  backdrop-filter: saturate(1.4) blur(10px);
  border-bottom: 1px solid var(--border);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 100%;
}

.header__brand {
  display: inline-flex;
  text-decoration: none;
  border-radius: 10px;
}

.header__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.header__about {
  display: none;
}

@media (min-width: 900px) {
  .header__about {
    display: inline-flex;
  }
}
</style>

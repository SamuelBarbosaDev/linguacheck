<template>
  <footer class="footer">
    <div class="container footer__inner">
      <p>
        <strong>LinguaCheck</strong> · revisão em português, inglês e espanhol.
        Correção avançada pelo <a href="https://languagetool.org" target="_blank" rel="noopener noreferrer">LanguageTool</a>
        e dicionários Hunspell de código aberto.
      </p>
      <nav class="footer__links" aria-label="Rodapé">
        <NuxtLink to="/sobre">
          Como funciona
        </NuxtLink>
        <NuxtLink to="/sobre#privacidade">
          Privacidade
        </NuxtLink>
        <a href="https://github.com/SamuelBarbosaDev/linguacheck" target="_blank" rel="noopener noreferrer">Código-fonte</a>
      </nav>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: 40px;
  padding: 24px 0 calc(32px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 13px;
}

.footer__inner {
  display: grid;
  gap: 12px;
}

.footer a {
  color: var(--text-2);
}

.footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

@media (min-width: 768px) {
  .footer__inner {
    grid-template-columns: 1fr auto;
    align-items: center;
  }
}
</style>

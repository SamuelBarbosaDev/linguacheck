<template>
  <span class="logo">
    <svg class="logo__mark" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0066CC" />
      <path d="M9 9.5h9.5M9 14.5h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round" />
      <path d="M9 19.5h4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55" />
      <path d="m15.5 20.5 3.2 3.2 6.3-7.2" fill="none" stroke="#7FD1FF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="logo__text">Lingua<strong>Check</strong></span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
}

.logo__mark {
  flex: none;
}

.logo__text {
  font-size: 18px;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.logo__text strong {
  font-weight: 750;
  color: var(--primary);
}
</style>

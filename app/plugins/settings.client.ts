/**
 * Carrega as preferências do localStorage logo após a hidratação — ler
 * antes disso faria o HTML do cliente divergir do pré-renderizado.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { load } = useSettings()
  nuxtApp.hook('app:suspense:resolve', load)
  // Navegação sem hidratação (ex.: página de erro) também precisa das preferências.
  nuxtApp.hook('app:mounted', () => {
    setTimeout(load, 0)
  })
})

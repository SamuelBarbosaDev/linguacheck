import type { VariantCode } from '~/engine/types'

/** Textos de exemplo com erros reais, para experimentar o revisor. */
export const SAMPLES: { variant: VariantCode, label: string, text: string }[] = [
  {
    variant: 'pt-BR',
    label: 'Português',
    text: 'Ontem eu fui no mercado com minha irmã, mais esqueci a lista de compras. Haviam muitas pessoas na fila e agente esperou quase uma hora. Fazem dois anos que não vejo um movimento tão grande.\n\nQuando chegamos, percebemos que os produto estavam errados e que o preço estava a nível de absurdo. Vou estar enviando as fotos para voce amanhã , se der tempo.',
  },
  {
    variant: 'en-US',
    label: 'English',
    text: 'Their going to the conference next week, but I\'m not sure if its worth it. He don\'t think the speakers is very good, and I could of finished my slides earlier if I had less meetings.\n\nAnyway, we have an unique oportunity to learn alot about the the industry. In order to prepare, I will make a decision about the hotel tomorow.',
  },
  {
    variant: 'es-ES',
    label: 'Español',
    text: 'Ayer fuimos a la playa con mis amigos. Habían muchas personas y la agua estaba muy fria. Pienso de que deberiamos volver el proximo mes.\n\nComo te fue en el examen? Me alegro que hayas aprobado. Nosotros va a celebrar el sábado en casa de Lucía, haber si puedes venir.',
  },
]

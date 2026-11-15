export interface Toast {
  id: number
  message: string
  tone: 'default' | 'success' | 'error'
  action?: { label: string, handler: () => void }
  timeout: number
}

let seq = 0

/** Notificações curtas (feedback de ações). */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function dismiss(id: number) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function show(message: string, opts: Partial<Omit<Toast, 'id' | 'message'>> = {}) {
    const toast: Toast = { id: ++seq, message, tone: opts.tone ?? 'default', action: opts.action, timeout: opts.timeout ?? 3500 }
    toasts.value = [...toasts.value.slice(-2), toast]
    if (toast.timeout > 0 && import.meta.client) setTimeout(() => dismiss(toast.id), toast.timeout)
    return toast.id
  }

  return { toasts, show, dismiss }
}

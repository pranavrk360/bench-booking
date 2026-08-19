import { useEffect, useState } from 'react'
import { Toast } from './Toast'

type Notice = { message: string; tone: 'success' | 'error' }

export function ToastHost() {
  const [notice, setNotice] = useState<Notice | null>(null)
  useEffect(() => { const receive = (event: Event) => { const detail = (event as CustomEvent<Notice>).detail; setNotice(detail) }; window.addEventListener('bench-notification', receive); return () => window.removeEventListener('bench-notification', receive) }, [])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(null), 4000); return () => window.clearTimeout(timer) }, [notice])
  return notice ? <Toast message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)}/> : null
}

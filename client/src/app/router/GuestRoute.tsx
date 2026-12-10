import { useEffect, useState, type ReactNode } from 'react'
import { isAxiosError } from 'axios'
import { Navigate } from 'react-router-dom'
import { getMe } from '../../shared/api/auth'

type Status = 'checking' | 'guest' | 'authenticated' | 'error'

export default function GuestRoute({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    let cancelled = false
    async function checkAuth() {
      if (!localStorage.getItem('token')) {
        setStatus('guest')
        return
      }
      try {
        await getMe()
        if (!cancelled) setStatus('authenticated')
      } catch (error) {
        if (cancelled) return
        if (isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('token')
          setStatus('guest')
        } else {
          setStatus('error')
        }
      }
    }
    void checkAuth()
    return () => { cancelled = true }
  }, [])

  if (status === 'checking') return <p>Проверяем вход...</p>
  if (status === 'error') return <p>Не удалось проверить вход. Проверьте соединение и обновите страницу.</p>
  if (status === 'authenticated') return <Navigate to="/user/sessions" replace />
  return children
}

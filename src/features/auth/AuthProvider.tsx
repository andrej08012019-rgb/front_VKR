import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Modal, Typography, message } from 'antd'
import { AuthContext } from './AuthContext'

// Через сколько бездействия сеанс завершается
const IDLE_TIMEOUT_MS = 15 * 60 * 1000
// За сколько до конца показывать предупреждение
const WARNING_MS = 60 * 1000

const STORAGE_KEY = 'auth_user'
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'] as const

// ВРЕМЕННО: учётные данные для разработки. Заменить запросом к бэкенду
// (например, POST /api/auth/login), иначе пароль виден в коде страницы.
const DEMO_LOGIN = 'admin'
const DEMO_PASSWORD = 'admin123'

function readStoredUser(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(readStoredUser)
  const [expired, setExpired] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  const lastActivity = useRef(Date.now())
  const warningShown = useRef(false)

  const clearSession = useCallback(() => {
    warningShown.current = false
    setSecondsLeft(null)
    setUser(null)
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* хранилище недоступно, сеанс и так сброшен в памяти */
    }
  }, [])

  const login = useCallback((l: string, p: string) => {
    if (l.trim() !== DEMO_LOGIN || p !== DEMO_PASSWORD) return false
    lastActivity.current = Date.now()
    setExpired(false)
    setUser(DEMO_LOGIN)
    try {
      sessionStorage.setItem(STORAGE_KEY, DEMO_LOGIN)
    } catch {
      /* без хранилища сеанс не переживёт перезагрузку страницы */
    }
    return true
  }, [])

  const logout = useCallback(() => {
    setExpired(false)
    clearSession()
  }, [clearSession])

  const keepAlive = () => {
    lastActivity.current = Date.now()
    warningShown.current = false
    setSecondsLeft(null)
  }

  // Отслеживание бездействия, пока пользователь вошёл
  useEffect(() => {
    if (!user) return
    lastActivity.current = Date.now()

    // Пока открыто предупреждение, движения мыши сеанс не продлевают:
    // только кнопка «Продолжить»
    const onActivity = () => {
      if (!warningShown.current) lastActivity.current = Date.now()
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))

    const timer = window.setInterval(() => {
      const idle = Date.now() - lastActivity.current
      if (idle >= IDLE_TIMEOUT_MS) {
        setExpired(true)
        clearSession()
        message.warning('Сеанс завершён из-за бездействия')
      } else if (idle >= IDLE_TIMEOUT_MS - WARNING_MS) {
        warningShown.current = true
        setSecondsLeft(Math.ceil((IDLE_TIMEOUT_MS - idle) / 1000))
      }
    }, 1000)

    return () => {
      window.clearInterval(timer)
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity))
    }
  }, [user, clearSession])

  const value = useMemo(() => ({ user, expired, login, logout }), [user, expired, login, logout])

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Modal
        open={secondsLeft !== null}
        title="Сеанс скоро завершится"
        okText="Продолжить работу"
        cancelText="Выйти"
        closable={false}
        mask={{ closable: false }}
        keyboard={false}
        onOk={keepAlive}
        onCancel={logout}
      >
        <Typography.Paragraph>
          Из-за бездействия сеанс завершится через {secondsLeft} с.
        </Typography.Paragraph>
      </Modal>
    </AuthContext.Provider>
  )
}

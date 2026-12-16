import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Modal, Typography, message } from 'antd'
import { getMe, login as apiLogin, logout as apiLogout } from '@/api/auth'
import { ApiError, setUnauthorizedHandler } from '@/api/client'
import { AuthContext } from './AuthContext'

// Через сколько бездействия сеанс завершается
const IDLE_TIMEOUT_MS = 15 * 60 * 1000
// За сколько до конца показывать предупреждение
const WARNING_MS = 60 * 1000

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  const lastActivity = useRef(Date.now())
  const warningShown = useRef(false)

  const clearSession = useCallback(() => {
    warningShown.current = false
    setSecondsLeft(null)
    setUser(null)
  }, [])

  // После перезагрузки страницы узнаём у сервера, жива ли сессия
  useEffect(() => {
    let cancelled = false
    getMe()
      .then((res) => {
        if (!cancelled) setUser(res.user)
      })
      .catch(() => {
        /* не вошёл или сервер недоступен: остаёмся гостем */
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // 401 на любом запросе значит, что сессия на сервере закончилась
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setExpired(true)
      clearSession()
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  const login = useCallback(async (l: string, p: string) => {
    try {
      const res = await apiLogin(l.trim(), p)
      lastActivity.current = Date.now()
      setExpired(false)
      setUser(res.user)
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return false
      throw e
    }
  }, [])

  const logout = useCallback(() => {
    setExpired(false)
    clearSession()
    apiLogout().catch(() => {
      /* локальный сеанс уже закрыт */
    })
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
        apiLogout().catch(() => {
          /* сервер мог уже закрыть сессию */
        })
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

  const value = useMemo(
    () => ({ user, loading, expired, login, logout }),
    [user, loading, expired, login, logout],
  )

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

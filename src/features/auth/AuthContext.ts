import { createContext, useContext } from 'react'

export interface AuthState {
  /** Логин вошедшего пользователя или null */
  user: string | null
  /** true, если прошлый сеанс завершился из-за бездействия */
  expired: boolean
  login: (login: string, password: string) => boolean
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth нужно вызывать внутри AuthProvider')
  return ctx
}

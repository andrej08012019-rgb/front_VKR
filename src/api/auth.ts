import { ApiError, request } from './client'

// Заглушка авторизации: вход проверяется локально, запросы на сервер не уходят.
// Включена по умолчанию. Чтобы вернуть настоящие запросы, задайте VITE_AUTH_STUB=false
// (например, в .env.local) и перезапустите dev-сервер.
const USE_STUB = import.meta.env.VITE_AUTH_STUB !== 'false'

const STUB_LOGIN = 'admin'
const STUB_PASSWORD = 'admin123'
const STUB_KEY = 'auth_stub_user'

const stubLogin = async (loginName: string, password: string) => {
  if (loginName !== STUB_LOGIN || password !== STUB_PASSWORD) {
    throw new ApiError(401, 'Неверный логин или пароль')
  }
  sessionStorage.setItem(STUB_KEY, loginName)
  return { user: loginName }
}

const stubLogout = async () => {
  sessionStorage.removeItem(STUB_KEY)
}

const stubGetMe = async () => {
  const user = sessionStorage.getItem(STUB_KEY)
  if (!user) throw new ApiError(401, 'Не авторизован')
  return { user }
}

export const login = (loginName: string, password: string) =>
  USE_STUB
    ? stubLogin(loginName, password)
    : request<{ user: string }>('/api/auth/login', {
        method: 'POST',
        body: { login: loginName, password },
      })

export const logout = () =>
  USE_STUB ? stubLogout() : request<void>('/api/auth/logout', { method: 'POST' })

export const getMe = () =>
  USE_STUB ? stubGetMe() : request<{ user: string }>('/api/auth/me')

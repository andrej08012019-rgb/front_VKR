import { request } from './client'

export const login = (loginName: string, password: string) =>
  request<{ user: string }>('/api/auth/login', {
    method: 'POST',
    body: { login: loginName, password },
  })

export const logout = () => request<void>('/api/auth/logout', { method: 'POST' })

export const getMe = () => request<{ user: string }>('/api/auth/me')

// Базовый клиент: JSON, cookie сессии, единый формат ошибок { error, fields }.
// Запросы идут на относительные адреса, а в разработке их проксирует Vite (vite.config.ts).

export class ApiError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

type Query = Record<string, string | number | boolean | undefined | null>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
}

// Вызывается при 401 на любом запросе, кроме самого входа
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

function buildUrl(path: string, query?: Query) {
  if (!query) return path
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    params.set(key, String(value))
  })
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}


export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body } = options

  const isFormData = body instanceof FormData

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: 'include',
      headers:
        body !== undefined && !isFormData
          ? { 'Content-Type': 'application/json' }
          : undefined,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Нет связи с сервером')
  }

  if (response.status === 401 && path !== '/api/auth/login') onUnauthorized?.()

  if (!response.ok) {
    let message = `Ошибка сервера (${response.status})`
    let fields: Record<string, string> | undefined
    try {
      const data = await response.json()
      if (typeof data?.error === 'string') message = data.error
      if (data?.fields && typeof data.fields === 'object') fields = data.fields
    } catch {
      /* тело не JSON, остаётся сообщение по умолчанию */
    }
    throw new ApiError(response.status, message, fields)
  }

  if (response.status === 204) return undefined as T
  return unwrap((await response.json()) as unknown) as T
}


// Бэк оборачивает успешные ответы в { items: <данные>, error: null }.
// Снимаем обёртку здесь, чтобы остальной код работал с самими данными.
function unwrap(data: unknown): unknown {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>
    const keys = Object.keys(obj)
    if (keys.length === 2 && 'items' in obj && 'error' in obj) {
      if (typeof obj.error === 'string' && obj.error) throw new ApiError(200, obj.error)
      return obj.items
    }
  }
  return data
}

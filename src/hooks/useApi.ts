import { useEffect, useState } from 'react'
import { ApiError } from '@/api/client'

interface Result<T> {
  key: string
  data?: T
  error?: string
}

/**
 * Загружает данные при смене key. Прошлые данные остаются на экране, пока
 * идёт новая загрузка (список не мигает при смене страницы или фильтра).
 */
export function useApi<T>(load: () => Promise<T>, key: string) {
  const [result, setResult] = useState<Result<T> | null>(null)
  const [tick, setTick] = useState(0)
  const requestKey = `${key}#${tick}`

  useEffect(() => {
    let cancelled = false
    load()
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, data })
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const error = e instanceof ApiError || e instanceof Error ? e.message : 'Ошибка загрузки'
        setResult({ key: requestKey, error })
      })
    return () => {
      cancelled = true
    }
    // load меняется на каждом рендере, поэтому запрос управляется только ключом
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey])

  const loading = result?.key !== requestKey
  return {
    data: result?.data,
    loading,
    error: loading ? undefined : result?.error,
    reload: () => setTick((t) => t + 1),
  }
}

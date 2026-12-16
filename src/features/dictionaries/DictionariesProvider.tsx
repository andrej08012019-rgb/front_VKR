import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { getDictionaries } from '@/api/dictionaries'
import { useApi } from '@/hooks/useApi'
import { DictionariesContext } from './DictionariesContext'
import type { DictKey } from './DictionariesContext'

// Справочники грузятся один раз при старте приложения
export function DictionariesProvider({ children }: { children: ReactNode }) {
  const { data, loading, error } = useApi(getDictionaries, 'dictionaries')

  const value = useMemo(() => {
    const maps = new Map<DictKey, Map<number, string>>()
    if (data) {
      ;(Object.keys(data) as DictKey[]).forEach((key) => {
        maps.set(key, new Map(data[key].map((d) => [d.id, d.name])))
      })
    }
    return {
      data: data ?? null,
      loading,
      error: error ?? null,
      nameOf: (dict: DictKey, id: number | null | undefined) =>
        id == null ? '—' : (maps.get(dict)?.get(id) ?? '—'),
    }
  }, [data, loading, error])

  return <DictionariesContext.Provider value={value}>{children}</DictionariesContext.Provider>
}

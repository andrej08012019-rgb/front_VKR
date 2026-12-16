import { createContext, useContext } from 'react'
import type { Dictionaries } from '@/features/events/types'

export type DictKey = keyof Dictionaries

export interface DictionariesState {
  data: Dictionaries | null
  loading: boolean
  error: string | null
  /** Название по id; если справочник не загружен или id нет, возвращает «—» */
  nameOf: (dict: DictKey, id: number | null | undefined) => string
}

export const DictionariesContext = createContext<DictionariesState | null>(null)

export function useDictionaries(): DictionariesState {
  const ctx = useContext(DictionariesContext)
  if (!ctx) throw new Error('useDictionaries нужно вызывать внутри DictionariesProvider')
  return ctx
}

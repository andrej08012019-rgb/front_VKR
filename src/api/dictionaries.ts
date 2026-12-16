import type { Dictionaries } from '@/features/events/types'
import { request } from './client'

// Берём только ожидаемые справочники; если бэк прислал лишние или не прислал какой-то,
// подставляем пустой список, чтобы приложение не падало на старте
export const getDictionaries = async (): Promise<Dictionaries> => {
  const raw = await request<Partial<Record<keyof Dictionaries, unknown>>>('/api/dictionaries')
  const list = (v: unknown) => (Array.isArray(v) ? (v as Dictionaries['kinds']) : [])
  return {
    kinds: list(raw.kinds),
    eventKinds: list(raw.eventKinds),
    chamberRoles: list(raw.chamberRoles),
    chambers: list(raw.chambers),
    members: list(raw.members),
  }
}

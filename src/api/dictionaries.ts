import type { Dictionaries } from '@/features/events/types'
import { request } from './client'

export const getDictionaries = () => request<Dictionaries>('/api/dictionaries')

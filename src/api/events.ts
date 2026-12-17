import type { ChamberEvent } from '@/features/events/types'
import { request } from './client'

export type SortKey = 'date_desc' | 'date_asc' | 'title_asc' | 'title_desc'

export interface EventQuery {
  q?: string
  dateFrom?: string
  dateTo?: string
  chamber?: number
  member?: number
  kind?: number
  eventKind?: number
  chamberRole?: number
  verified?: boolean // только для админского списка
  sort?: SortKey
  page?: number
  pageSize?: number
}

export interface EventsPage {
  total: number // записей после фильтров
  verified: number
  page: number
  pageSize: number
  pages: number
  items: ChamberEvent[]
}

// Что отправляет форма создания и изменения
export interface EventInput {
  title: string
  summary?: string
  content?: string
  chamber: number
  members: number[]
  kind?: number
  eventKind?: number
  chamberRole?: number
  date: string
  linkOs?: string
  linkVk?: string
}

// Сырые данные: формат бэкенда ещё уточняется, поэтому разбор в одном месте.
type RawEvent = Omit<ChamberEvent, 'members' | 'verified'> & {
  members?: number[]
  member?: number | null
  verified?: boolean
  verify?: boolean
}

type RawPage = Omit<EventsPage, 'items'> & { items: RawEvent[] }

function normalize(raw: RawEvent): ChamberEvent {
  const { member, verify, ...rest } = raw
  return {
    ...rest,
    members: raw.members ?? (member != null ? [member] : []),
    verified: raw.verified ?? verify ?? false,
  }
}

const normalizePage = (raw: RawPage): EventsPage => ({ ...raw, items: raw.items.map(normalize) })

// Тело запроса на создание и изменение: имя поля с членами палаты меняется здесь
const toPayload = (input: EventInput) => ({ ...input })

export const getEvents = async (query: EventQuery) =>
  normalizePage(await request<RawPage>('/api/events', { query: { ...query } }))

export const getLatestEvents = async (limit = 5) => {
  const response = await request<RawPage>(
    '/api/events/latest',
    { query: { limit } }
  )

  return response.items.map(normalize)
}

export const getAdminEvents = async (query: EventQuery) =>
  normalizePage(await request<RawPage>('/api/admin/events', { query: { ...query } }))

export const createEvent = async (input: EventInput) =>
  normalize(await request<RawEvent>('/api/admin/events', { method: 'POST', body: toPayload(input) }))

export const updateEvent = async (id: number, input: EventInput) =>
  normalize(
    await request<RawEvent>(`/api/admin/events/${id}`, { method: 'PUT', body: toPayload(input) }),
  )

export const verifyEvent = async (id: number) =>
  normalize(await request<RawEvent>(`/api/admin/events/${id}/verify`, { method: 'PATCH' }))

export const deleteEvent = (id: number) =>
  request<void>(`/api/admin/events/${id}`, { method: 'DELETE' })

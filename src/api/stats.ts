import { request } from './client'

export interface Stats {
  total: number
  thisYear: number
  lastMonth: number // за последние 30 дней
  byChamber: { chamber: number; count: number }[] // chamber это id палаты
  byMonth: number[] // 12 чисел, январь первым
}

// Если бэк не прислал часть полей, подставляем нули, а не роняем главную страницу
export const getStats = async (): Promise<Stats> => {
  const raw = await request<Partial<Stats>>('/api/stats')
  return {
    total: raw.total ?? 0,
    thisYear: raw.thisYear ?? 0,
    lastMonth: raw.lastMonth ?? 0,
    byChamber: Array.isArray(raw.byChamber) ? raw.byChamber : [],
    byMonth:
      Array.isArray(raw.byMonth) && raw.byMonth.length === 12 ? raw.byMonth : Array(12).fill(0),
  }
}

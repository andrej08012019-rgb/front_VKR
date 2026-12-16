import { request } from './client'

export interface Stats {
  total: number
  thisYear: number
  lastMonth: number // за последние 30 дней
  byChamber: { chamber: number; count: number }[] // chamber это id палаты
  byMonth: number[] // 12 чисел, январь первым
}

export const getStats = () => request<Stats>('/api/stats')


import { request } from './client'

export interface CreateReportParams {
  type: number
  chamber: number
  year: number
  quarter?: number
}

export interface ReportData {
  report_info: {
    quarter: number
    year: number
    chamber: string
  }
  activities: {
    items: Array<{
      id: number
      title: string
      linkOs: string | null
      linkVk: string | null
      kind: number | null
      eventKind: number | null
      chamber: number
      chamberRole: number | null
      date: string
      content: string | null
      verify: boolean
    }>
    stats: {
  amount: {
    'Всего': number
    'Мероприятия': number
    'Поздравления': number
    'Информационные посты': number
    'Прочее': number
  }
  event_types: {
    заседание: number
    форум: number
    конференция: number
    круглый_стол: number
    слушания: number
    акция: number
    совещание: number
    семинар: number
    встреча: number
    приём_граждан: number
    другое: number
  }
}
  }
  members: Record<string, number>
  evaluation: {
    value: number
    reason: string
  }
  recomandations: string
}

export interface CreateReportResponse {
  now: ReportData
  prev: ReportData
}

export const createReport = (params: CreateReportParams) =>
  request<CreateReportResponse>('/api/reports/create/', {
    query: {
      type: params.type,
      chamber: params.chamber,
      year: params.year,
      quarter: params.quarter,
    },
  })

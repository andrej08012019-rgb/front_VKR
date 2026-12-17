import { request } from './client'
import type { LogLevel } from '@/features/admin/RunLog'

export interface ParserLog {
  datetime: string
  level: LogLevel
  message: string
}

export interface ParserStatus {
  /** Номер запуска, если бэкенд его отдаёт (так надёжнее всего отличить новый запуск от прошлого) */
  id: number | null
  /** Текст этапа от бэкенда («Парсинг…», «Закончил» и т.д.) */
  status: string
  startedAt: string | null
  finishedAt: string | null
  dateFrom: string | null
  dateTo: string | null
  chamber: number | null
  logs: ParserLog[]
}

interface RawStatus {
  id?: number | null
  runId?: number | null
  status?: string
  startedAt?: string | null
  finishedAt?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  chamber?: number | null
  logs?: { datetime: string; level?: string; status?: string; message?: string }[]
}

const LEVELS: Record<string, LogLevel> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  warn: 'warning',
  error: 'error',
  critical: 'error',
}

export interface StartParseParams {
  chamberId: number
  dateFrom: string
  dateTo: string
}

// В документе параметры указаны и в адресе, и в теле, поэтому отправляются оба варианта


export const startParse = ({ chamberId, dateFrom, dateTo }: StartParseParams) => {
  const formData = new FormData()

  formData.append('chamber_id', String(chamberId))
  formData.append('dateFrom', dateFrom)
  formData.append('dateTo', dateTo)

  return request<{ id: number }>('/parserManager/start_parse', {
    method: 'POST',
    body: formData,
  })
}



export async function getParserStatus(): Promise<ParserStatus> {
  const raw = await request<RawStatus>('/parserManager/status')
  return {
    id: raw.id ?? raw.runId ?? null,
    status: raw.status ?? '',
    startedAt: raw.startedAt ?? null,
    finishedAt: raw.finishedAt ?? null,
    dateFrom: raw.dateFrom ?? null,
    dateTo: raw.dateTo ?? null,
    chamber: raw.chamber ?? null,
    logs: (raw.logs ?? []).map((l) => ({
      datetime: l.datetime,
      level: LEVELS[(l.level ?? 'info').toLowerCase()] ?? 'info',
      message: l.status ?? l.message ?? '',
    })),
  }
}

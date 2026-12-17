import type { CreateReportResponse } from '../../api/reports'

export type ReportType = 'annual' | 'quarterly'

export interface ReportParams {
  type: ReportType
  year: number
  chamber?: number
  chamberName?: string
  quarter?: number
  report?: CreateReportResponse
}
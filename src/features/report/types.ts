export type ReportType = 'annual' | 'quarterly'

export interface ReportParams {
  type: ReportType
  year: number
  chamber?: string // только для квартального отчёта
  quarter?: number // только для квартального отчёта
}
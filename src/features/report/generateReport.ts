import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import type { ReportParams } from './types'

const TEMPLATE_URL = '/templates/quarterly-report.docx'
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const ROMAN = ['I', 'II', 'III', 'IV']

// Что подставлять вместо {{палата}} в заголовке:
// «ПО ОБЩЕСТВЕННОЙ ПАЛАТЕ {{палата}} ТЮМЕНСКОЙ ОБЛАСТИ».
// Поправь тексты под свои реальные палаты.
const CHAMBER_TITLES: Record<string, string> = {
  'Общественная палата Тюменской области': '',
  'Общественная палата г. Тюмени': 'ГОРОДА ТЮМЕНИ',
  'Общественная палата г. Тобольска': 'ГОРОДА ТОБОЛЬСКА',
  'Общественная палата г. Ишима': 'ГОРОДА ИШИМА',
}

export async function generateQuarterlyReport(p: ReportParams): Promise<Blob> {
  const response = await fetch(TEMPLATE_URL)
  if (!response.ok) throw new Error('Не удалось загрузить шаблон отчёта')

  const zip = new PizZip(await response.arrayBuffer())
  const doc = new Docxtemplater(zip, {
    delimiters: { start: '{{', end: '}}' },
    paragraphLoop: true,
    linebreaks: true,
  })

  doc.render({
    палата: CHAMBER_TITLES[p.chamber ?? ''] ?? (p.chamber ?? '').toUpperCase(),
    номер: ROMAN[(p.quarter ?? 1) - 1],
    год: String(p.year),
  })

  return doc.getZip().generate({ type: 'blob', mimeType: DOCX_MIME })
}

export function reportFileName(p: ReportParams) {
  const chamber = (p.chamber ?? '').replace(/[^\p{L}\p{N}]+/gu, '_')
  return `report-${chamber}-${p.year}-q${p.quarter}.docx`
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

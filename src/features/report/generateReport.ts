
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import type { ReportParams } from './types'

const TEMPLATE_URL = '/templates/quarterly-report.docx'
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const ROMAN = ['I', 'II', 'III', 'IV']

const CHAMBER_TITLES: Record<string, string> = {
  'Общественная палата Тюменской области': '',
  'Общественная палата г. Тюмени': 'ГОРОДА ТЮМЕНИ',
  'Общественная палата г. Тобольска': 'ГОРОДА ТОБОЛЬСКА',
  'Общественная палата г. Ишима': 'ГОРОДА ИШИМА',
}

interface ChartItem {
  label: string
  value: number
}

function createColumnChart(items: ChartItem[]): string {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Не удалось создать Canvas')
  }

  canvas.width = 1400
  canvas.height = 700

  const width = canvas.width
  const height = canvas.height

  const left = 90
  const right = 50
  const top = 65
  const bottom = 230

  const chartWidth = width - left - right
  const chartHeight = height - top - bottom

  const maxValue = Math.max(...items.map((item) => item.value), 1)
  const step = Math.ceil(maxValue / 5) || 1
  const maxScale = step * 5

  // Фон
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Горизонтальные линии и значения шкалы
  ctx.font = '22px Arial'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'

  for (let i = 0; i <= 5; i++) {
    const value = step * i
    const y = top + chartHeight - (value / maxScale) * chartHeight

    ctx.strokeStyle = '#dddddd'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(width - right, y)
    ctx.stroke()

    ctx.fillStyle = '#555555'
    ctx.fillText(String(value), left - 15, y)
  }

  // Столбцы
  const slotWidth = chartWidth / items.length
  const barWidth = Math.min(slotWidth * 0.55, 100)

  items.forEach((item, index) => {
    const barHeight = (item.value / maxScale) * chartHeight

    const x =
      left + index * slotWidth + (slotWidth - barWidth) / 2

    const y = top + chartHeight - barHeight

    ctx.fillStyle = '#8fae84'
    ctx.fillRect(x, y, barWidth, barHeight)

    // Значение над столбцом
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 24px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(String(item.value), x + barWidth / 2, y - 10)

    // Подпись под столбцом
    ctx.save()
    ctx.translate(x + barWidth / 2, top + chartHeight + 25)
    ctx.rotate(-Math.PI / 4)

    ctx.fillStyle = '#333333'
    ctx.font = '22px Arial'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(item.label.replace(/_/g, ' '), 0, 0)

    ctx.restore()
  })

  return canvas.toDataURL('image/png').split(',')[1]
}

export async function generateQuarterlyReport(
  p: ReportParams,
): Promise<Blob> {
  if (!p.report) {
    throw new Error('Данные отчёта не получены от сервера')
  }

  const response = await fetch(TEMPLATE_URL)

  if (!response.ok) {
    throw new Error('Не удалось загрузить шаблон отчёта')
  }

  const zip = new PizZip(await response.arrayBuffer())

  const doc = new Docxtemplater(zip, {
    delimiters: { start: '{{', end: '}}' },
    paragraphLoop: true,
    linebreaks: true,
  })
  const now = p.report.now

  const prev = p.report.prev

  const members = Object.entries(now.members)

  const [activeMember, activeMemberCount] =
    members.sort((a, b) => b[1] - a[1])[0] ?? ['Нет данных', 0]

  const currentEvents = now.activities.stats.amount['Мероприятия']
  const previousEvents = prev.activities.stats.amount['Мероприятия']

  const eventDiff = Math.abs(currentEvents - previousEvents)

  const eventDiffText =
    currentEvents > previousEvents
      ? 'больше'
      : currentEvents < previousEvents
        ? 'меньше'
        : 'столько же'

  

  // Первая диаграмма: виды мероприятий
  const eventTypes = now.activities.stats.event_types

  const eventItems: ChartItem[] = [
    { label: 'Заседание', value: eventTypes.заседание },
    { label: 'Форум', value: eventTypes.форум },
    { label: 'Конференция', value: eventTypes.конференция },
    { label: 'Круглый стол', value: eventTypes.круглый_стол },
    { label: 'Слушания', value: eventTypes.слушания },
    { label: 'Акция', value: eventTypes.акция },
    { label: 'Совещание', value: eventTypes.совещание },
    { label: 'Семинар', value: eventTypes.семинар },
    { label: 'Встреча', value: eventTypes.встреча },
    { label: 'Приём граждан', value: eventTypes.приём_граждан },
    { label: 'Другое', value: eventTypes.другое },
  ]

  // Вторая диаграмма: виды активностей
  const amounts = now.activities.stats.amount

  const activityItems: ChartItem[] = [
    {
      label: 'Информационные посты',
      value: amounts['Информационные посты'],
    },
    {
      label: 'Поздравления',
      value: amounts['Поздравления'],
    },
    {
      label: 'Мероприятия',
      value: amounts['Мероприятия'],
    },
  ]

  // Подставляем текстовые значения
  const chamberName = p.chamberName ?? ''

  doc.render({
    палата:
      CHAMBER_TITLES[chamberName] ?? chamberName.toUpperCase(),
    номер: ROMAN[(p.quarter ?? 1) - 1],
    год: String(p.year),
    event_count: currentEvents,
    event_diff: eventDiff,
    event_diff_text: eventDiffText,
    active_member: activeMember,
    active_member_count: activeMemberCount,



    activities: now.activities.items.map((item) => ({
    date: item.date,
    title: item.title,
    link: item.linkOs || item.linkVk || '—',
  })),
  })

  // Заменяем изображения диаграмм в DOCX
  const outputZip = doc.getZip()

  outputZip.file(
    'word/media/image1.png',
    createColumnChart(eventItems),
    { base64: true },
  )

  outputZip.file(
    'word/media/image2.png',
    createColumnChart(activityItems),
    { base64: true },
  )

  return outputZip.generate({
    type: 'blob',
    mimeType: DOCX_MIME,
  })
}

export function reportFileName(p: ReportParams) {
  const chamber = (p.chamberName ?? '').replace(/[^\p{L}\p{N}]+/gu, '_')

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

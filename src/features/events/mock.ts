import type { ChamberEvent } from './types'

export const CHAMBERS = [
  'Общественная палата Тюменской области',
  'Общественная палата г. Тюмени',
  'Общественная палата г. Тобольска',
  'Общественная палата г. Ишима',
]

// Тестовые данные: 27 мероприятий. Потом заменим на запрос к API.
export const EVENTS: ChamberEvent[] = Array.from({ length: 27 }, (_, i) => {
  const date = new Date(2026, 10, 28 - i * 7)
  return {
    id: i + 1,
    title: `Мероприятие №${i + 1}`,
    date: date.toISOString().slice(0, 10),
    chamber: CHAMBERS[i % CHAMBERS.length],
    place: 'Тюмень',
    description: 'Краткое описание мероприятия.',
  }
})
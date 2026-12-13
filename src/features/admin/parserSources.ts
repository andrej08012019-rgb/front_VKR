export type SourceType = 'Сайты палат' | 'ВКонтакте' | 'СМИ'

export interface ParserSource {
  id: number
  type: SourceType
  owner: string // палата или издание
  url: string
}

export const SOURCE_TYPES: SourceType[] = ['Сайты палат', 'ВКонтакте', 'СМИ']

// Макет: тестовые источники. Потом заменим ответом GET /api/sources.
export const PARSER_SOURCES: ParserSource[] = [
  { id: 1, type: 'Сайты палат', owner: 'Общественная палата Тюменской области', url: 'https://www.op72.ru' },
  { id: 2, type: 'Сайты палат', owner: 'Общественная палата г. Тюмени', url: 'https://example.ru/tyumen' },
  { id: 3, type: 'Сайты палат', owner: 'Общественная палата г. Тобольска', url: 'https://example.ru/tobolsk' },
  { id: 4, type: 'Сайты палат', owner: 'Общественная палата г. Ишима', url: 'https://example.ru/ishim' },
  { id: 5, type: 'ВКонтакте', owner: 'Общественная палата Тюменской области', url: 'https://vk.com/op72' },
  { id: 6, type: 'ВКонтакте', owner: 'Общественная палата г. Тюмени', url: 'https://vk.com/example1' },
  { id: 7, type: 'ВКонтакте', owner: 'Общественная палата г. Тобольска', url: 'https://vk.com/example2' },
  { id: 8, type: 'СМИ', owner: 'Тюменская правда', url: 'https://example.ru/smi1' },
  { id: 9, type: 'СМИ', owner: 'Тюменские известия', url: 'https://example.ru/smi2' },
]

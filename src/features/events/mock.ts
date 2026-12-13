import type { ChamberEvent, Dictionary } from './types'

// Справочники из БД. Потом заменим на запросы к API.
export const KINDS: Dictionary[] = [
  { id: 1, name: 'Не определено' },
  { id: 2, name: 'Мероприятие' },
  { id: 3, name: 'Поздравление' },
  { id: 4, name: 'Информационный пост' },
]

export const CHAMBER_ROLES: Dictionary[] = [
  { id: 1, name: 'Не определено' },
  { id: 2, name: 'Организатор' },
  { id: 3, name: 'Участник' },
]

export const EVENT_KINDS: Dictionary[] = [
  { id: 1, name: 'Не определено' },
  { id: 2, name: 'заседание' },
  { id: 3, name: 'форум' },
  { id: 4, name: 'конференция' },
  { id: 5, name: 'круглый стол' },
  { id: 6, name: 'слушания' },
  { id: 7, name: 'акция' },
  { id: 8, name: 'совещание' },
  { id: 9, name: 'семинар' },
  { id: 10, name: 'встреча' },
  { id: 11, name: 'приём граждан' },
]

// Временные названия палат. Потом коллега подставит из БД.
export const CHAMBERS = [
  'Общественная палата Тюменской области',
  'Общественная палата г. Тюмени',
  'Общественная палата г. Тобольска',
  'Общественная палата г. Ишима',
]

// Временные ФИО членов палаты. Потом коллега подставит из БД.
export const MEMBERS = [
  'Иванов Иван Иванович',
  'Петрова Мария Сергеевна',
  'Сидоров Алексей Николаевич',
  'Кузнецова Ольга Павловна',
  'Смирнов Дмитрий Андреевич',
]

const SAMPLE_CONTENT =
  'в тюмени прошло мероприятие с участием членов общественной палаты  обсудили актуальные вопросы развития региона  представители власти и общественности наметили план совместной работы на ближайший период'

const REAL_EXAMPLE: ChamberEvent = {
  id: 1,
  title: 'Безграничные возможности',
  summary: '',
  kind: 'Мероприятие',
  eventKind: 'заседание',
  member: MEMBERS[0],
  chamber: CHAMBERS[0],
  chamberRole: 'Организатор',
  linkOs: 'https://www.op72.ru/assets/191026_vozmojnosti.pdf',
  linkVk: 'https://vk.ru/wall-163090795_3544',
  date: '2026-10-19',
  content:
    'безграничные возможности  заседание экспертной группы премии «безграничные возможности»  состоялось в тюмени  в  департаменте  социального  развития  тюменской  области  прошло  заседание  региональной экспертной группы всероссийского конкурсапремии «безграничные  возможности»  этой  премией  отмечают  людей  проекты  и  практики  которые  делают участие в жизни общества доступнее  в составе экспертной комиссии региона – 15 человек в том числе и председатель  комиссии  по  социальной  политике  поддержке  семьи  материнства  детства  и  отцовства общественной палаты тюменской области наталия ситова',
}

// Тестовые данные: 27 мероприятий (первое взято из БД).
export const EVENTS: ChamberEvent[] = [
  REAL_EXAMPLE,
  ...Array.from({ length: 26 }, (_, i): ChamberEvent => {
    const n = i + 2
    const date = new Date(2026, 10, 28 - i * 7)
    return {
      id: n,
      title: `Мероприятие №${n}`,
      summary: n % 3 === 0 ? '' : 'Краткое описание мероприятия.',
      kind: KINDS[n % KINDS.length].name,
      eventKind: EVENT_KINDS[n % EVENT_KINDS.length].name,
      member: MEMBERS[n % MEMBERS.length],
      chamber: CHAMBERS[n % CHAMBERS.length],
      chamberRole: CHAMBER_ROLES[n % CHAMBER_ROLES.length].name,
      linkOs: n % 4 === 0 ? '' : 'https://www.op72.ru/',
      linkVk: n % 5 === 0 ? '' : 'https://vk.com/',
      date: date.toISOString().slice(0, 10),
      content: SAMPLE_CONTENT,
    }
  }),
]
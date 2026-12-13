// Поля соответствуют таблице в БД. Справочники (kind, event_kind, chamber,
// chamber_role) бэкенд отдаёт уже названиями, а не id.
export interface ChamberEvent {
  id: number
  title: string
  summary: string // summury в БД; может быть пустым
  kind: string // вид активности (activitykinds)
  eventKind: string // тип мероприятия (eventkinds), event_kind в БД
  member: string // ФИО члена палаты (chamber в БД, id → ФИО)
  chamberRole: string // роль члена палаты (chamberroles), chamber_role в БД
  chamber: string // название палаты; откуда берётся, уточняется
  linkOs: string // ссылка на сайт, link_os в БД
  linkVk: string // ссылка на ВК, link_vk в БД
  date: string // ISO YYYY-MM-DD, published_at в БД
  content: string // полный текст
}

export interface Dictionary {
  id: number
  name: string
}
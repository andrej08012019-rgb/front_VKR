// Мероприятие в том виде, как его отдаёт бэкенд: справочные поля это id.
// Названия подставляются на фронте по справочникам (features/dictionaries).
export interface ChamberEvent {
  id: number
  title: string
  summary: string // может быть пустым
  content: string // полный текст
  kind: number // вид активности (activitykinds)
  eventKind: number // тип мероприятия (eventkinds)
  chamber: number // палата
  members: number[] // члены палаты, упомянутые в мероприятии (их может быть несколько)
  chamberRole: number // роль (chamberroles)
  linkOs: string // ссылка на сайт
  linkVk: string // ссылка на ВК
  date: string // YYYY-MM-DD, дата публикации
  verified: boolean // проверено сотрудником аппарата
}

export interface Dictionary {
  id: number
  name: string
}

export interface Dictionaries {
  kinds: Dictionary[]
  eventKinds: Dictionary[]
  chamberRoles: Dictionary[]
  chambers: Dictionary[]
  members: Dictionary[]
}

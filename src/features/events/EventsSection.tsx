import { useMemo, useState } from 'react'
import {
  Badge,
  Button,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  List,
  Modal,
  Pagination,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import { FilterOutlined, GlobalOutlined, LinkOutlined, UserOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { CHAMBER_ROLES, CHAMBERS, EVENTS, EVENT_KINDS, KINDS, MEMBERS } from './mock'
import type { ChamberEvent } from './types'

const PAGE_SIZE = 5

type Period = [Dayjs | null, Dayjs | null] | null

// Фильтры, которые задаются в окне «Фильтры»
interface Filters {
  period: Period
  chamber?: string
  member?: string
  kind?: string
  eventKind?: string
  chamberRole?: string
}

type SortKey = 'date_desc' | 'date_asc' | 'title_asc' | 'title_desc'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'date_desc', label: 'Сначала новые' },
  { value: 'date_asc', label: 'Сначала старые' },
  { value: 'title_asc', label: 'По названию А–Я' },
  { value: 'title_desc', label: 'По названию Я–А' },
]

const EMPTY_FILTERS: Filters = { period: null }

const byTitle = (a: ChamberEvent, b: ChamberEvent) =>
  a.title.localeCompare(b.title, 'ru', { numeric: true })

const SORTERS: Record<SortKey, (a: ChamberEvent, b: ChamberEvent) => number> = {
  date_desc: (a, b) => b.date.localeCompare(a.date),
  date_asc: (a, b) => a.date.localeCompare(b.date),
  title_asc: byTitle,
  title_desc: (a, b) => byTitle(b, a),
}

const ROLE_COLORS: Record<string, string> = {
  Организатор: 'green',
  Участник: 'cyan',
}

const toOptions = (names: string[]) => names.map((n) => ({ value: n, label: n }))

function EventsSection() {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sort, setSort] = useState<SortKey>('date_desc')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ChamberEvent | null>(null)

  const activeCount = [
    filters.period,
    filters.chamber,
    filters.member,
    filters.kind,
    filters.eventKind,
    filters.chamberRole,
  ].filter(Boolean).length

  const openFilters = () => {
    setDraft(filters)
    setFiltersOpen(true)
  }

  const applyFilters = (next: Filters) => {
    setFilters(next)
    setPage(1)
    setFiltersOpen(false)
  }

  const filtered = useMemo(() => {
    const [from, to] = filters.period ?? [null, null]
    const q = search.trim().toLowerCase()
    return EVENTS.filter((e) => {
      const d = dayjs(e.date)
      if (from && d.isBefore(from.startOf('day'))) return false
      if (to && d.isAfter(to.endOf('day'))) return false
      if (filters.chamber && e.chamber !== filters.chamber) return false
      if (filters.member && e.member !== filters.member) return false
      if (filters.kind && e.kind !== filters.kind) return false
      if (filters.eventKind && e.eventKind !== filters.eventKind) return false
      if (filters.chamberRole && e.chamberRole !== filters.chamberRole) return false
      if (q && !`${e.title} ${e.summary} ${e.content} ${e.member}`.toLowerCase().includes(q)) return false
      return true
    }).sort(SORTERS[sort])
  }, [filters, search, sort])

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const filterTag = (label: string, key: keyof Filters) => (
    <Tag key={key} closable onClose={() => applyFilters({ ...filters, [key]: undefined })}>
      {label}
    </Tag>
  )

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Space wrap>
        <Input.Search
          allowClear
          placeholder="Поиск по названию и тексту"
          style={{ width: 320 }}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        <Badge count={activeCount} size="small">
          <Button icon={<FilterOutlined />} onClick={openFilters}>
            Фильтры
          </Button>
        </Badge>
        <Select
          value={sort}
          options={SORT_OPTIONS}
          style={{ width: 200 }}
          onChange={(value) => {
            setSort(value)
            setPage(1)
          }}
        />
      </Space>

      {activeCount > 0 && (
        <Space wrap size={[8, 8]}>
          {filters.period?.[0] &&
            filters.period?.[1] &&
            filterTag(
              `${filters.period[0].format('DD.MM.YYYY')} – ${filters.period[1].format('DD.MM.YYYY')}`,
              'period',
            )}
          {filters.chamber && filterTag(filters.chamber, 'chamber')}
          {filters.member && filterTag(filters.member, 'member')}
          {filters.kind && filterTag(filters.kind, 'kind')}
          {filters.eventKind && filterTag(filters.eventKind, 'eventKind')}
          {filters.chamberRole && filterTag(`Роль: ${filters.chamberRole}`, 'chamberRole')}
          <Button type="link" size="small" onClick={() => applyFilters(EMPTY_FILTERS)}>
            Сбросить всё
          </Button>
        </Space>
      )}

      <Typography.Text type="secondary">Найдено: {filtered.length}</Typography.Text>

      <List
        bordered
        style={{ background: '#fff' }}
        dataSource={pageItems}
        locale={{ emptyText: <Empty description="Мероприятий по выбранным условиям нет" /> }}
        renderItem={(event) => (
          <List.Item style={{ cursor: 'pointer' }} onClick={() => setSelected(event)}>
            <List.Item.Meta
              title={event.title}
              description={
                <>
                  {/* Если краткого содержания нет, показываем начало текста */}
                  <Typography.Paragraph
                    type="secondary"
                    style={{ marginBottom: 8 }}
                    ellipsis={{ rows: 2 }}
                  >
                    {event.summary || event.content}
                  </Typography.Paragraph>
                  <Space wrap size={[0, 4]}>
                    <Tag color="geekblue">{event.kind}</Tag>
                    <Tag color="blue">{event.eventKind}</Tag>
                    <Tag>{event.chamber}</Tag>
                    <Tag icon={<UserOutlined />}>{event.member}</Tag>
                    <Tag color={ROLE_COLORS[event.chamberRole]}>Роль: {event.chamberRole}</Tag>
                  </Space>
                </>
              }
            />
            <Space orientation="vertical" align="end" size={4}>
              <Typography.Text type="secondary">
                {dayjs(event.date).format('DD.MM.YYYY')}
              </Typography.Text>
              <Space size={4} onClick={(e) => e.stopPropagation()}>
                {event.linkOs && (
                  <Button
                    size="small"
                    type="link"
                    icon={<GlobalOutlined />}
                    href={event.linkOs}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Сайт
                  </Button>
                )}
                {event.linkVk && (
                  <Button
                    size="small"
                    type="link"
                    icon={<LinkOutlined />}
                    href={event.linkVk}
                    target="_blank"
                    rel="noreferrer"
                  >
                    ВК
                  </Button>
                )}
              </Space>
            </Space>
          </List.Item>
        )}
      />

      <Pagination
        align="center"
        current={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
        showSizeChanger={false}
        onChange={setPage}
      />

      <Modal
        title="Фильтры"
        open={filtersOpen}
        onCancel={() => setFiltersOpen(false)}
        footer={[
          <Button key="reset" onClick={() => setDraft(EMPTY_FILTERS)}>
            Сбросить
          </Button>,
          <Button key="apply" type="primary" onClick={() => applyFilters(draft)}>
            Применить
          </Button>,
        ]}
      >
        <Form layout="vertical">
          <Form.Item label="Общественная палата">
            <Select
              allowClear
              placeholder="Любая"
              value={draft.chamber}
              options={toOptions(CHAMBERS)}
              onChange={(value) => setDraft((d) => ({ ...d, chamber: value }))}
            />
          </Form.Item>
          <Form.Item label="Член палаты">
            <Select
              allowClear
              showSearch
              placeholder="Любой"
              value={draft.member}
              options={toOptions(MEMBERS)}
              onChange={(value) => setDraft((d) => ({ ...d, member: value }))}
            />
          </Form.Item>
          <Form.Item label="Роль в палате">
            <Select
              allowClear
              placeholder="Любая"
              value={draft.chamberRole}
              options={toOptions(CHAMBER_ROLES.map((r) => r.name))}
              onChange={(value) => setDraft((d) => ({ ...d, chamberRole: value }))}
            />
          </Form.Item>
          <Form.Item label="Вид активности">
            <Select
              allowClear
              placeholder="Любой"
              value={draft.kind}
              options={toOptions(KINDS.map((k) => k.name))}
              onChange={(value) => setDraft((d) => ({ ...d, kind: value }))}
            />
          </Form.Item>
          <Form.Item label="Тип мероприятия">
            <Select
              allowClear
              placeholder="Любой"
              value={draft.eventKind}
              options={toOptions(EVENT_KINDS.map((k) => k.name))}
              onChange={(value) => setDraft((d) => ({ ...d, eventKind: value }))}
            />
          </Form.Item>
          <Form.Item label="Период публикации">
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="DD.MM.YYYY"
              value={draft.period as [Dayjs, Dayjs] | null}
              onChange={(value) => setDraft((d) => ({ ...d, period: value }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={selected?.title}
        open={!!selected}
        onClose={() => setSelected(null)}
        size="large"
      >
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Вид активности">{selected.kind}</Descriptions.Item>
            <Descriptions.Item label="Тип мероприятия">{selected.eventKind}</Descriptions.Item>
            <Descriptions.Item label="Палата">{selected.chamber}</Descriptions.Item>
            <Descriptions.Item label="Член палаты">{selected.member}</Descriptions.Item>
            <Descriptions.Item label="Роль в палате">{selected.chamberRole}</Descriptions.Item>
            <Descriptions.Item label="Дата публикации">
              {dayjs(selected.date).format('DD.MM.YYYY')}
            </Descriptions.Item>
            <Descriptions.Item label="Краткое содержание">
              {selected.summary || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Сайт палаты">
              {selected.linkOs ? (
                <a href={selected.linkOs} target="_blank" rel="noreferrer">
                  {selected.linkOs}
                </a>
              ) : (
                '—'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="ВКонтакте">
              {selected.linkVk ? (
                <a href={selected.linkVk} target="_blank" rel="noreferrer">
                  {selected.linkVk}
                </a>
              ) : (
                '—'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Текст">{selected.content}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </Space>
  )
}

export default EventsSection
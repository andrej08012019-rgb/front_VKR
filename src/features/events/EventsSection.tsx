import { useState } from 'react'
import {
  Alert,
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
import { getEvents } from '@/api/events'
import type { EventQuery, SortKey } from '@/api/events'
import { useApi } from '@/hooks/useApi'
import { useDebounced } from '@/hooks/useDebounced'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import type { DictKey } from '@/features/dictionaries/DictionariesContext'
import type { ChamberEvent, Dictionary } from './types'

const PAGE_SIZE = 5
const MAX_MEMBER_TAGS = 3

type Period = [Dayjs | null, Dayjs | null] | null

// Фильтры, которые задаются в окне «Фильтры» (справочные значения это id)
interface Filters {
  period: Period
  chamber?: number
  member?: number
  kind?: number
  eventKind?: number
  chamberRole?: number
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'date_desc', label: 'Сначала новые' },
  { value: 'date_asc', label: 'Сначала старые' },
  { value: 'title_asc', label: 'По названию А–Я' },
  { value: 'title_desc', label: 'По названию Я–А' },
]

const EMPTY_FILTERS: Filters = { period: null }

const ROLE_COLORS: Record<string, string> = {
  Организатор: 'green',
  Участник: 'cyan',
}

const toOptions = (list: Dictionary[] | undefined) =>
  (list ?? []).map((d) => ({ value: d.id, label: d.name }))

function EventsSection() {
  const { data: dicts, loading: dictsLoading, nameOf } = useDictionaries()

  const [searchInput, setSearchInput] = useState('')
  const search = useDebounced(searchInput, 300)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sort, setSort] = useState<SortKey>('date_desc')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ChamberEvent | null>(null)

  const [from, to] = filters.period ?? [null, null]
  const query: EventQuery = {
    q: search.trim() || undefined,
    dateFrom: from?.format('YYYY-MM-DD'),
    dateTo: to?.format('YYYY-MM-DD'),
    chamber: filters.chamber,
    member: filters.member,
    kind: filters.kind,
    eventKind: filters.eventKind,
    chamberRole: filters.chamberRole,
    sort,
    page,
    pageSize: PAGE_SIZE,
  }
  const { data, loading, error, reload } = useApi(() => getEvents(query), JSON.stringify(query))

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

  const filterTag = (label: string, key: keyof Filters) => (
    <Tag key={key} closable onClose={() => applyFilters({ ...filters, [key]: undefined })}>
      {label}
    </Tag>
  )

  const idTag = (dict: DictKey, key: keyof Filters, prefix = '') => {
    const id = filters[key] as number | undefined
    return id != null ? filterTag(`${prefix}${nameOf(dict, id)}`, key) : null
  }

  const memberNames = (event: ChamberEvent) => event.members.map((id) => nameOf('members', id))

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Space wrap>
        <Input.Search
          allowClear
          placeholder="Поиск по названию и тексту"
          style={{ width: 320 }}
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value)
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
          {from &&
            to &&
            filterTag(`${from.format('DD.MM.YYYY')} – ${to.format('DD.MM.YYYY')}`, 'period')}
          {idTag('chambers', 'chamber')}
          {idTag('members', 'member')}
          {idTag('kinds', 'kind')}
          {idTag('eventKinds', 'eventKind')}
          {idTag('chamberRoles', 'chamberRole', 'Роль: ')}
          <Button type="link" size="small" onClick={() => applyFilters(EMPTY_FILTERS)}>
            Сбросить всё
          </Button>
        </Space>
      )}

      {error && (
        <Alert
          type="error"
          showIcon
          title="Не удалось загрузить мероприятия"
          description={error}
          action={
            <Button size="small" onClick={reload}>
              Повторить
            </Button>
          }
        />
      )}

      <Typography.Text type="secondary">Найдено: {data?.total ?? '…'}</Typography.Text>

      <List
        bordered
        loading={loading}
        style={{ background: '#fff' }}
        dataSource={data?.items ?? []}
        locale={{ emptyText: <Empty description="Мероприятий по выбранным условиям нет" /> }}
        renderItem={(event) => {
          const members = memberNames(event)
          return (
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
                      <Tag color="geekblue">{nameOf('kinds', event.kind)}</Tag>
                      <Tag color="blue">{nameOf('eventKinds', event.eventKind)}</Tag>
                      <Tag>{nameOf('chambers', event.chamber)}</Tag>
                      {members.slice(0, MAX_MEMBER_TAGS).map((name, i) => (
                        <Tag key={`${name}-${i}`} icon={<UserOutlined />}>
                          {name}
                        </Tag>
                      ))}
                      {members.length > MAX_MEMBER_TAGS && (
                        <Tag>+{members.length - MAX_MEMBER_TAGS}</Tag>
                      )}
                      <Tag color={ROLE_COLORS[nameOf('chamberRoles', event.chamberRole)]}>
                        Роль: {nameOf('chamberRoles', event.chamberRole)}
                      </Tag>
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
          )
        }}
      />

      <Pagination
        align="center"
        current={page}
        pageSize={PAGE_SIZE}
        total={data?.total ?? 0}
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
              showSearch={{ optionFilterProp: 'label' }}
              loading={dictsLoading}
              placeholder="Любая"
              value={draft.chamber}
              options={toOptions(dicts?.chambers)}
              onChange={(value) => setDraft((d) => ({ ...d, chamber: value }))}
            />
          </Form.Item>
          <Form.Item label="Член палаты">
            <Select
              allowClear
              showSearch={{ optionFilterProp: 'label' }}
              loading={dictsLoading}
              placeholder="Любой"
              value={draft.member}
              options={toOptions(dicts?.members)}
              onChange={(value) => setDraft((d) => ({ ...d, member: value }))}
            />
          </Form.Item>
          <Form.Item label="Роль в палате">
            <Select
              allowClear
              loading={dictsLoading}
              placeholder="Любая"
              value={draft.chamberRole}
              options={toOptions(dicts?.chamberRoles)}
              onChange={(value) => setDraft((d) => ({ ...d, chamberRole: value }))}
            />
          </Form.Item>
          <Form.Item label="Вид активности">
            <Select
              allowClear
              loading={dictsLoading}
              placeholder="Любой"
              value={draft.kind}
              options={toOptions(dicts?.kinds)}
              onChange={(value) => setDraft((d) => ({ ...d, kind: value }))}
            />
          </Form.Item>
          <Form.Item label="Тип мероприятия">
            <Select
              allowClear
              loading={dictsLoading}
              placeholder="Любой"
              value={draft.eventKind}
              options={toOptions(dicts?.eventKinds)}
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

      <Drawer title={selected?.title} open={!!selected} onClose={() => setSelected(null)} size="large">
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Вид активности">
              {nameOf('kinds', selected.kind)}
            </Descriptions.Item>
            <Descriptions.Item label="Тип мероприятия">
              {nameOf('eventKinds', selected.eventKind)}
            </Descriptions.Item>
            <Descriptions.Item label="Палата">{nameOf('chambers', selected.chamber)}</Descriptions.Item>
            <Descriptions.Item label="Члены палаты">
              {memberNames(selected).join(', ') || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Роль в палате">
              {nameOf('chamberRoles', selected.chamberRole)}
            </Descriptions.Item>
            <Descriptions.Item label="Дата публикации">
              {dayjs(selected.date).format('DD.MM.YYYY')}
            </Descriptions.Item>
            <Descriptions.Item label="Краткое содержание">{selected.summary || '—'}</Descriptions.Item>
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

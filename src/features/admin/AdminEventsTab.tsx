import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { CheckOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { ApiError } from '@/api/client'
import {
  createEvent,
  deleteEvent,
  getAdminEvents,
  updateEvent,
  verifyEvent,
} from '@/api/events'
import type { EventInput } from '@/api/events'
import { useApi } from '@/hooks/useApi'
import { useDebounced } from '@/hooks/useDebounced'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import type { ChamberEvent, Dictionary } from '@/features/events/types'

const PAGE_SIZE = 8

interface FormValues {
  title: string
  summary?: string
  content?: string
  chamber: number
  members: number[]
  kind?: number
  eventKind?: number
  chamberRole?: number
  date: Dayjs
  linkOs?: string
  linkVk?: string
}

type StatusFilter = 'all' | 'verified' | 'pending'

const toOptions = (list: Dictionary[] | undefined) =>
  (list ?? []).map((d) => ({ value: d.id, label: d.name }))

function AdminEventsTab() {
  const { data: dicts, loading: dictsLoading, nameOf } = useDictionaries()
  const [form] = Form.useForm<FormValues>()

  const [searchInput, setSearchInput] = useState('')
  const search = useDebounced(searchInput, 300)
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ChamberEvent | 'new' | null>(null)
  const [saving, setSaving] = useState(false)

  const query = {
    q: search.trim() || undefined,
    verified: status === 'all' ? undefined : status === 'verified',
    sort: 'date_desc' as const,
    page,
    pageSize: PAGE_SIZE,
  }
  const list = useApi(() => getAdminEvents(query), JSON.stringify(query))

  // Счётчики в карточках берутся отдельным запросом без фильтров
  const summary = useApi(() => getAdminEvents({ page: 1, pageSize: 1 }), 'admin-summary')
  const total = summary.data?.total ?? 0
  const verifiedCount = summary.data?.verified ?? 0

  const reloadAll = () => {
    list.reload()
    summary.reload()
  }

  const fail = (e: unknown, fallback: string) =>
    message.error(e instanceof Error ? e.message : fallback)

  const handleVerify = async (id: number) => {
    try {
      await verifyEvent(id)
      message.success('Отмечено как проверенное')
      reloadAll()
    } catch (e) {
      fail(e, 'Не удалось отметить мероприятие')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteEvent(id)
      message.success('Мероприятие удалено')
      // Если удалили последнюю запись на странице, возвращаемся на предыдущую
      if (list.data && list.data.items.length === 1 && page > 1) setPage(page - 1)
      reloadAll()
    } catch (e) {
      fail(e, 'Не удалось удалить мероприятие')
    }
  }

  const save = async () => {
    const v = await form.validateFields()
    const input: EventInput = {
      title: v.title,
      summary: v.summary ?? '',
      content: v.content ?? '',
      chamber: v.chamber,
      members: v.members,
      // Если не выбраны, бэкенд ставит «Не определено»
      kind: v.kind,
      eventKind: v.eventKind,
      chamberRole: v.chamberRole,
      date: v.date.format('YYYY-MM-DD'),
      linkOs: v.linkOs ?? '',
      linkVk: v.linkVk ?? '',
    }

    setSaving(true)
    try {
      if (editing === 'new') {
        await createEvent(input)
        message.success('Мероприятие добавлено')
      } else if (editing) {
        await updateEvent(editing.id, input)
        message.success('Изменения сохранены')
      }
      setEditing(null)
      reloadAll()
    } catch (e) {
      // Ошибки валидации сервера показываем у полей формы
      if (e instanceof ApiError && e.fields) {
        form.setFields(
          Object.entries(e.fields).map(([name, msg]) => ({ name: name as keyof FormValues, errors: [msg] })),
        )
      }
      fail(e, 'Не удалось сохранить мероприятие')
    } finally {
      setSaving(false)
    }
  }

  const columns: TableColumnsType<ChamberEvent> = [
    { title: 'Название', dataIndex: 'title', width: 220, ellipsis: true },
    {
      title: 'Дата',
      dataIndex: 'date',
      width: 110,
      render: (d: string) => dayjs(d).format('DD.MM.YYYY'),
    },
    { title: 'Палата', dataIndex: 'chamber', width: 220, ellipsis: true, render: (id: number) => nameOf('chambers', id) },
    {
      title: 'Члены палаты',
      dataIndex: 'members',
      width: 200,
      ellipsis: true,
      render: (ids: number[]) => ids.map((id) => nameOf('members', id)).join(', ') || '—',
    },
    {
      title: 'Вид',
      dataIndex: 'kind',
      width: 160,
      render: (id: number) => <Tag color="geekblue">{nameOf('kinds', id)}</Tag>,
    },
    {
      title: 'Тип',
      dataIndex: 'eventKind',
      width: 140,
      render: (id: number) => <Tag color="blue">{nameOf('eventKinds', id)}</Tag>,
    },
    { title: 'Роль', dataIndex: 'chamberRole', width: 130, render: (id: number) => nameOf('chamberRoles', id) },
    {
      title: 'Статус',
      dataIndex: 'verified',
      width: 130,
      render: (v: boolean) =>
        v ? <Tag color="green">Проверено</Tag> : <Tag color="orange">Ждёт проверки</Tag>,
    },
    {
      title: 'Действия',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          {!record.verified && (
            <Tooltip title="Отметить как проверенное">
              <Button size="small" icon={<CheckOutlined />} onClick={() => handleVerify(record.id)} />
            </Tooltip>
          )}
          <Tooltip title="Изменить">
            <Button size="small" icon={<EditOutlined />} onClick={() => setEditing(record)} />
          </Tooltip>
          <Popconfirm
            title="Удалить мероприятие?"
            okText="Удалить"
            cancelText="Отмена"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const initialValues: Partial<FormValues> =
    editing && editing !== 'new'
      ? { ...editing, date: dayjs(editing.date) }
      : { members: [], date: dayjs() }

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Всего записей" value={total} loading={summary.loading && !summary.data} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Ждут проверки"
              value={total - verifiedCount}
              loading={summary.loading && !summary.data}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Проверено" value={verifiedCount} loading={summary.loading && !summary.data} />
          </Card>
        </Col>
      </Row>

      <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="Поиск по названию, тексту и члену палаты"
            style={{ width: 340 }}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value)
              setPage(1)
            }}
          />
          <Select<StatusFilter>
            value={status}
            style={{ width: 180 }}
            onChange={(value) => {
              setStatus(value)
              setPage(1)
            }}
            options={[
              { value: 'all', label: 'Все статусы' },
              { value: 'pending', label: 'Ждут проверки' },
              { value: 'verified', label: 'Проверено' },
            ]}
          />
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          Добавить мероприятие
        </Button>
      </Space>

      {list.error && (
        <Alert
          type="error"
          showIcon
          title="Не удалось загрузить мероприятия"
          description={list.error}
          action={
            <Button size="small" onClick={list.reload}>
              Повторить
            </Button>
          }
        />
      )}

      <Table<ChamberEvent>
        rowKey="id"
        size="middle"
        bordered
        loading={list.loading}
        style={{ background: '#fff' }}
        columns={columns}
        dataSource={list.data?.items ?? []}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: list.data?.total ?? 0,
          showSizeChanger: false,
          onChange: setPage,
        }}
        scroll={{ x: 1300 }}
      />

      <Modal
        title={editing === 'new' ? 'Новое мероприятие' : 'Редактирование мероприятия'}
        open={editing !== null}
        okText="Сохранить"
        cancelText="Отмена"
        confirmLoading={saving}
        width={640}
        destroyOnHidden
        onOk={save}
        onCancel={() => setEditing(null)}
      >
        <Form<FormValues> form={form} layout="vertical" initialValues={initialValues}>
          <Form.Item name="title" label="Название" rules={[{ required: true, message: 'Введите название' }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="date" label="Дата публикации" rules={[{ required: true, message: 'Укажите дату' }]}>
                <DatePicker format="DD.MM.YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="chamber" label="Палата" rules={[{ required: true, message: 'Выберите палату' }]}>
                <Select
                  showSearch={{ optionFilterProp: 'label' }}
                  loading={dictsLoading}
                  options={toOptions(dicts?.chambers)}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="members"
            label="Члены палаты"
            rules={[{ required: true, message: 'Выберите хотя бы одного члена палаты' }]}
          >
            <Select
              mode="multiple"
              showSearch={{ optionFilterProp: 'label' }}
              loading={dictsLoading}
              options={toOptions(dicts?.members)}
            />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="chamberRole" label="Роль в палате">
                <Select
                  allowClear
                  placeholder="Не определено"
                  loading={dictsLoading}
                  options={toOptions(dicts?.chamberRoles)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="kind" label="Вид активности">
                <Select
                  allowClear
                  placeholder="Не определено"
                  loading={dictsLoading}
                  options={toOptions(dicts?.kinds)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="eventKind" label="Тип мероприятия">
                <Select
                  allowClear
                  placeholder="Не определено"
                  loading={dictsLoading}
                  options={toOptions(dicts?.eventKinds)}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="summary" label="Краткое содержание">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="content" label="Текст">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="linkOs" label="Ссылка на сайт">
                <Input placeholder="https://" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="linkVk" label="Ссылка на ВК">
                <Input placeholder="https://" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </Space>
  )
}

export default AdminEventsTab

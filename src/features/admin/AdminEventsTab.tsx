import { useMemo, useState } from 'react'
import {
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
import {
  CHAMBER_ROLES,
  CHAMBERS,
  EVENTS,
  EVENT_KINDS,
  KINDS,
  MEMBERS,
} from '@/features/events/mock'
import type { ChamberEvent } from '@/features/events/types'

// В админке к мероприятию добавляется отметка о проверке сотрудником аппарата
type AdminEvent = ChamberEvent & { verified: boolean }

interface FormValues {
  title: string
  summary?: string
  content?: string
  chamber: string
  member: string
  kind: string
  eventKind: string
  chamberRole: string
  date: Dayjs
  linkOs?: string
  linkVk?: string
}

type StatusFilter = 'all' | 'verified' | 'pending'

const toOptions = (names: string[]) => names.map((n) => ({ value: n, label: n }))

function AdminEventsTab() {
  const [events, setEvents] = useState<AdminEvent[]>(() =>
    EVENTS.map((e, i) => ({ ...e, verified: i % 3 !== 0 })),
  )
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [editing, setEditing] = useState<AdminEvent | 'new' | null>(null)
  const [form] = Form.useForm<FormValues>()

  const verifiedCount = events.filter((e) => e.verified).length

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events
      .filter((e) => {
        if (status === 'verified' && !e.verified) return false
        if (status === 'pending' && e.verified) return false
        if (q && !`${e.title} ${e.member}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [events, search, status])

  const save = async () => {
    const v = await form.validateFields()
    const data = {
      title: v.title,
      summary: v.summary ?? '',
      content: v.content ?? '',
      chamber: v.chamber,
      member: v.member,
      kind: v.kind,
      eventKind: v.eventKind,
      chamberRole: v.chamberRole,
      date: v.date.format('YYYY-MM-DD'),
      linkOs: v.linkOs ?? '',
      linkVk: v.linkVk ?? '',
    }
    if (editing === 'new') {
      setEvents((prev) => [
        { ...data, id: Math.max(0, ...prev.map((e) => e.id)) + 1, verified: false },
        ...prev,
      ])
      message.success('Мероприятие добавлено')
    } else if (editing) {
      setEvents((prev) => prev.map((e) => (e.id === editing.id ? { ...e, ...data } : e)))
      message.success('Изменения сохранены')
    }
    setEditing(null)
  }

  const columns: TableColumnsType<AdminEvent> = [
    { title: 'Название', dataIndex: 'title', width: 220, ellipsis: true },
    {
      title: 'Дата',
      dataIndex: 'date',
      width: 110,
      render: (d: string) => dayjs(d).format('DD.MM.YYYY'),
    },
    { title: 'Член палаты', dataIndex: 'member', width: 200, ellipsis: true },
    { title: 'Вид', dataIndex: 'kind', width: 160, render: (v: string) => <Tag color="geekblue">{v}</Tag> },
    { title: 'Тип', dataIndex: 'eventKind', width: 140, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: 'Роль', dataIndex: 'chamberRole', width: 130 },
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
              <Button
                size="small"
                icon={<CheckOutlined />}
                onClick={() =>
                  setEvents((prev) =>
                    prev.map((e) => (e.id === record.id ? { ...e, verified: true } : e)),
                  )
                }
              />
            </Tooltip>
          )}
          <Tooltip title="Изменить">
            <Button size="small" icon={<EditOutlined />} onClick={() => setEditing(record)} />
          </Tooltip>
          <Popconfirm
            title="Удалить мероприятие?"
            okText="Удалить"
            cancelText="Отмена"
            onConfirm={() => setEvents((prev) => prev.filter((e) => e.id !== record.id))}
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
      : {
          kind: 'Не определено',
          eventKind: 'Не определено',
          chamberRole: 'Не определено',
          date: dayjs(),
        }

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Всего записей" value={events.length} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Ждут проверки" value={events.length - verifiedCount} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Проверено" value={verifiedCount} />
          </Card>
        </Col>
      </Row>

      <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="Поиск по названию и члену палаты"
            style={{ width: 320 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select<StatusFilter>
            value={status}
            style={{ width: 180 }}
            onChange={setStatus}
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

      <Table<AdminEvent>
        rowKey="id"
        size="middle"
        bordered
        style={{ background: '#fff' }}
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 8, showSizeChanger: false }}
        scroll={{ x: 1100 }}
      />

      <Modal
        title={editing === 'new' ? 'Новое мероприятие' : 'Редактирование мероприятия'}
        open={editing !== null}
        okText="Сохранить"
        cancelText="Отмена"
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
                <Select options={toOptions(CHAMBERS)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="member" label="Член палаты" rules={[{ required: true, message: 'Выберите члена палаты' }]}>
                <Select showSearch options={toOptions(MEMBERS)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="chamberRole" label="Роль в палате">
                <Select options={toOptions(CHAMBER_ROLES.map((r) => r.name))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="kind" label="Вид активности">
                <Select options={toOptions(KINDS.map((k) => k.name))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="eventKind" label="Тип мероприятия">
                <Select options={toOptions(EVENT_KINDS.map((k) => k.name))} />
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

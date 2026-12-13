import { useState } from 'react'
import { Alert, Button, Space, Switch, Table, Tag, message } from 'antd'
import type { TableColumnsType } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'

interface Source {
  id: number
  type: 'Сайт' | 'ВКонтакте' | 'СМИ'
  owner: string
  url: string
  active: boolean
}

// Макет: тестовые источники. Потом заменим данными из API.
const INITIAL: Source[] = [
  { id: 1, type: 'Сайт', owner: 'Общественная палата Тюменской области', url: 'https://www.op72.ru', active: true },
  { id: 2, type: 'ВКонтакте', owner: 'Общественная палата Тюменской области', url: 'https://vk.com/op72', active: true },
  { id: 3, type: 'Сайт', owner: 'Общественная палата г. Тюмени', url: 'https://example.ru/tyumen', active: true },
  { id: 4, type: 'ВКонтакте', owner: 'Общественная палата г. Тобольска', url: 'https://vk.com/example', active: false },
  { id: 5, type: 'СМИ', owner: 'Тюменская правда', url: 'https://example.ru/smi', active: true },
  { id: 6, type: 'СМИ', owner: 'Тюменские известия', url: 'https://example.ru/izvestia', active: true },
]

const TYPE_COLORS: Record<Source['type'], string> = {
  Сайт: 'blue',
  ВКонтакте: 'geekblue',
  СМИ: 'purple',
}

function AdminSourcesTab() {
  const [sources, setSources] = useState<Source[]>(INITIAL)

  const columns: TableColumnsType<Source> = [
    {
      title: 'Тип',
      dataIndex: 'type',
      width: 130,
      render: (t: Source['type']) => <Tag color={TYPE_COLORS[t]}>{t}</Tag>,
    },
    { title: 'Палата / издание', dataIndex: 'owner' },
    {
      title: 'Адрес',
      dataIndex: 'url',
      render: (u: string) => (
        <a href={u} target="_blank" rel="noreferrer">
          {u}
        </a>
      ),
    },
    {
      title: 'Сбор данных',
      dataIndex: 'active',
      width: 130,
      render: (active: boolean, record) => (
        <Switch
          checked={active}
          onChange={(checked) =>
            setSources((prev) => prev.map((s) => (s.id === record.id ? { ...s, active: checked } : s)))
          }
        />
      ),
    },
    {
      title: 'Действия',
      key: 'actions',
      width: 110,
      render: () => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => message.info('Макет: форма источника пока не подключена')} />
          <Button size="small" danger icon={<DeleteOutlined />} onClick={() => message.info('Макет: удаление пока не подключено')} />
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        title="Здесь задаются ресурсы палат (сайт, ВК) и перечень СМИ, с которых собирается информация. Раздел пока работает как макет."
      />
      <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => message.info('Макет: форма источника пока не подключена')}
        >
          Добавить источник
        </Button>
      </Space>
      <Table<Source>
        rowKey="id"
        bordered
        style={{ background: '#fff' }}
        columns={columns}
        dataSource={sources}
        pagination={false}
      />
    </Space>
  )
}

export default AdminSourcesTab

import { useMemo, useState } from 'react'
import { Button, Input, Segmented, Space, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'

export type LogLevel = 'info' | 'success' | 'warning' | 'error'

export interface LogEntry {
  key: number
  time: string // HH:mm:ss
  level: LogLevel
  source: string
  message: string
}

const LEVEL_VIEW: Record<LogLevel, { color: string; label: string }> = {
  info: { color: 'default', label: 'Инфо' },
  success: { color: 'success', label: 'Успешно' },
  warning: { color: 'warning', label: 'Предупреждение' },
  error: { color: 'error', label: 'Ошибка' },
}

type LevelFilter = 'all' | 'info' | 'success' | 'warning' | 'error'

const baseColumns: TableColumnsType<LogEntry> = [
  { title: 'Время', dataIndex: 'time', width: 150 },
  {
    title: 'Уровень',
    dataIndex: 'level',
    width: 150,
    render: (l: LogLevel) => <Tag color={LEVEL_VIEW[l].color}>{LEVEL_VIEW[l].label}</Tag>,
  },
  { title: 'Источник', dataIndex: 'source', width: 230, ellipsis: true },
  { title: 'Сообщение', dataIndex: 'message' },
]

function downloadLog(entries: LogEntry[]) {
  const text = entries
    .map((e) => `[${e.time}] [${LEVEL_VIEW[e.level].label}] ${e.source}: ${e.message}`)
    .join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'parser-log.txt'
  a.click()
  URL.revokeObjectURL(url)
}

function RunLog({
  entries,
  height = 320,
  showSource = true,
}: {
  entries: LogEntry[]
  height?: number
  showSource?: boolean
}) {
  const columns = showSource ? baseColumns : baseColumns.filter((c) => 'dataIndex' in c && c.dataIndex !== 'source')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [search, setSearch] = useState('')

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((e) => {
      if (level !== 'all' && e.level !== level) return false
      if (q && !`${e.source} ${e.message}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [entries, level, search])

  const count = (l: LogLevel) => entries.filter((e) => e.level === l).length

  return (
    <Space orientation="vertical" size="small" style={{ width: '100%' }}>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
        <Space wrap>
          <Segmented<LevelFilter>
            value={level}
            onChange={setLevel}
            options={[
              { value: 'all', label: 'Все' },
              { value: 'info', label: `Инфо (${count('info')})` },
              ...(count('success') > 0
                ? [{ value: 'success' as const, label: `Успешно (${count('success')})` }]
                : []),
              { value: 'warning', label: `Предупреждения (${count('warning')})` },
              { value: 'error', label: `Ошибки (${count('error')})` },
            ]}
          />
          <Input.Search
            allowClear
            placeholder="Поиск по источнику и сообщению"
            style={{ width: 260 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Space>
        <Button
          icon={<DownloadOutlined />}
          disabled={entries.length === 0}
          onClick={() => downloadLog(shown)}
        >
          Скачать .txt
        </Button>
      </Space>
      <Typography.Text type="secondary">
        Показано: {shown.length} из {entries.length}
      </Typography.Text>
      <Table<LogEntry>
        rowKey="key"
        size="small"
        columns={columns}
        dataSource={shown}
        pagination={false}
        scroll={{ y: height }}
      />
    </Space>
  )
}

export default RunLog

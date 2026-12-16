import { useEffect, useRef, useState } from 'react'
import type { Key } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Drawer,
  Empty,
  Form,
  InputNumber,
  Progress,
  Radio,
  Row,
  Space,
  Switch,
  Table,
  Tag,
  Tree,
  Typography,
} from 'antd'
import type { TableColumnsType, TreeDataNode } from 'antd'
import { PlayCircleOutlined, StopOutlined, SyncOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import RunLog from './RunLog'
import type { LogEntry, LogLevel } from './RunLog'
import { PARSER_SOURCES, SOURCE_TYPES } from './parserSources'
import type { ParserSource } from './parserSources'

type RunMode = 'new' | 'refresh'
type SourceStatus = 'pending' | 'running' | 'done' | 'error' | 'stopped'

interface ParserParams {
  period: [Dayjs, Dayjs]
  mode: RunMode
  retries: number
  timeoutSec: number
  classify: boolean
}

interface SourceRow {
  source: ParserSource
  status: SourceStatus
  found: number
  message: string
}

interface HistoryItem {
  key: number
  startedAt: string
  period: string
  sourcesCount: number
  found: number
  status: string
  logs: LogEntry[]
}

const STATUS_VIEW: Record<SourceStatus, { color: string; label: string }> = {
  pending: { color: 'default', label: 'Ожидает' },
  running: { color: 'processing', label: 'Идёт сбор' },
  done: { color: 'success', label: 'Готово' },
  error: { color: 'error', label: 'Ошибка' },
  stopped: { color: 'warning', label: 'Остановлено' },
}

// Макет: имитация сбора. Источник с этим id «недоступен», чтобы показать обработку ошибки.
const FAILING_SOURCE_ID = 7
// Источник, по которому за период ничего не найдено
const EMPTY_SOURCE_ID = 9
const STEP_MS = 1100

const treeData: TreeDataNode[] = SOURCE_TYPES.map((type) => ({
  key: `group-${type}`,
  title: type,
  children: PARSER_SOURCES.filter((s) => s.type === type).map((s) => ({
    key: `src-${s.id}`,
    title: s.owner,
  })),
}))

const ALL_SOURCE_KEYS = PARSER_SOURCES.map((s) => `src-${s.id}`)

function quarterRange(offset: number): [Dayjs, Dayjs] {
  const q = Math.floor(dayjs().month() / 3) + offset
  const start = dayjs().month(0).startOf('month').add(q * 3, 'month')
  return [start, start.add(2, 'month').endOf('month')]
}

const PERIOD_PRESETS = [
  { label: 'Последние 7 дней', value: [dayjs().subtract(7, 'day'), dayjs()] as [Dayjs, Dayjs] },
  { label: 'Текущий квартал', value: quarterRange(0) },
  { label: 'Прошлый квартал', value: quarterRange(-1) },
]

const sampleLogs = (items: [LogLevel, string, string][]): LogEntry[] =>
  items.map(([level, source, message], i) => ({
    key: i,
    time: `09:1${i}:0${i}`,
    level,
    source,
    message,
  }))

const INITIAL_HISTORY: HistoryItem[] = [
  {
    key: 2,
    startedAt: '01.10.2026 09:12',
    period: '01.07.2026 – 30.09.2026',
    sourcesCount: 9,
    found: 64,
    status: 'Успешно',
    logs: sampleLogs([
      ['info', 'Система', 'Запуск парсера. Источников: 9'],
      ['success', 'Общественная палата Тюменской области', 'Найдено публикаций: 12, новых: 12'],
      ['warning', 'Тюменская правда', 'Пропущено дублей: 2'],
      ['info', 'Система', 'Запуск завершён. Найдено: 64, ошибок: 0'],
    ]),
  },
  {
    key: 1,
    startedAt: '03.07.2026 10:40',
    period: '01.04.2026 – 30.06.2026',
    sourcesCount: 8,
    found: 51,
    status: 'С ошибками',
    logs: sampleLogs([
      ['info', 'Система', 'Запуск парсера. Источников: 8'],
      ['error', 'Общественная палата г. Тобольска (ВКонтакте)', 'Ресурс недоступен, источник пропущен'],
      ['warning', 'Общественная палата г. Ишима', 'Публикации за указанный период не найдены'],
      ['info', 'Система', 'Запуск завершён. Найдено: 51, ошибок: 1'],
    ]),
  },
]

function ParserTab() {
  const [form] = Form.useForm<ParserParams>()
  const [checked, setChecked] = useState<Key[]>([])
  const [sourcesError, setSourcesError] = useState(false)
  const [rows, setRows] = useState<SourceRow[]>([])
  const [running, setRunning] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>(INITIAL_HISTORY)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [logView, setLogView] = useState<HistoryItem | null>(null)

  const timer = useRef<number | undefined>(undefined)
  const stopRequested = useRef(false)
  const startedAt = useRef('')
  const periodLabel = useRef('')

  // Останавливаем имитацию при уходе со страницы
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const selectedSources = PARSER_SOURCES.filter((s) => checked.includes(`src-${s.id}`))

  const finishRun = (local: SourceRow[], stopped: boolean, runLogs: LogEntry[]) => {
    window.clearTimeout(timer.current)
    setRunning(false)
    const hasErrors = local.some((r) => r.status === 'error')
    setHistory((prev) => [
      {
        key: Date.now(),
        startedAt: startedAt.current,
        period: periodLabel.current,
        sourcesCount: local.length,
        found: local.reduce((sum, r) => sum + r.found, 0),
        status: stopped ? 'Остановлен' : hasErrors ? 'С ошибками' : 'Успешно',
        logs: runLogs,
      },
      ...prev,
    ])
  }

  const startRun = (values: ParserParams) => {
    if (selectedSources.length === 0) {
      setSourcesError(true)
      return
    }
    setSourcesError(false)

    const local: SourceRow[] = selectedSources.map((source) => ({
      source,
      status: 'pending',
      found: 0,
      message: '',
    }))

    // Журнал запуска: что нашли, что не нашли, какие были ошибки
    const runLogs: LogEntry[] = []
    const push = (level: LogLevel, source: string, message: string) => {
      runLogs.push({ key: runLogs.length, time: dayjs().format('HH:mm:ss'), level, source, message })
      setLogs([...runLogs])
    }

    stopRequested.current = false
    startedAt.current = dayjs().format('DD.MM.YYYY HH:mm')
    periodLabel.current = `${values.period[0].format('DD.MM.YYYY')} – ${values.period[1].format('DD.MM.YYYY')}`
    setRows([...local])
    setRunning(true)
    push(
      'info',
      'Система',
      `Запуск парсера. Период: ${periodLabel.current}, источников: ${local.length}, режим: ${
        values.mode === 'new' ? 'только новые' : 'обновление'
      }`,
    )

    let i = 0
    const next = () => {
      if (stopRequested.current) {
        local.forEach((r) => {
          if (r.status === 'pending' || r.status === 'running') {
            r.status = 'stopped'
            r.message = 'Запуск остановлен пользователем'
          }
        })
        setRows([...local])
        push('warning', 'Система', 'Запуск остановлен пользователем')
        finishRun(local, true, runLogs)
        return
      }
      if (i >= local.length) {
        const errors = local.filter((r) => r.status === 'error').length
        const found = local.reduce((sum, r) => sum + r.found, 0)
        push('info', 'Система', `Запуск завершён. Найдено: ${found}, ошибок: ${errors}`)
        finishRun(local, false, runLogs)
        return
      }

      const row = local[i]
      const name = `${row.source.owner} (${row.source.type})`
      row.status = 'running'
      setRows([...local])
      push('info', name, `Начат сбор: ${row.source.url}`)

      timer.current = window.setTimeout(() => {
        const id = row.source.id
        if (id === FAILING_SOURCE_ID) {
          for (let attempt = 1; attempt <= values.retries; attempt++) {
            push(
              'warning',
              name,
              `Попытка ${attempt} из ${values.retries}: ресурс недоступен (таймаут ${values.timeoutSec} с)`,
            )
          }
          push('error', name, 'Ресурс недоступен, источник пропущен')
          row.status = 'error'
          row.message = `Ресурс недоступен. Повторов выполнено: ${values.retries}`
        } else if (id === EMPTY_SOURCE_ID) {
          push('warning', name, 'Публикации за указанный период не найдены')
          row.status = 'done'
          row.message = 'Публикаций не найдено'
        } else {
          const found = 3 + ((id * 7) % 9)
          const dups = id % 3
          push(
            'success',
            name,
            values.mode === 'new'
              ? `Найдено публикаций: ${found}, новых: ${found - dups}`
              : `Найдено публикаций: ${found}, обновлено записей: ${found}`,
          )
          if (values.mode === 'new' && dups > 0) push('warning', name, `Пропущено дублей: ${dups}`)
          if (values.classify) {
            push('info', name, `Классифицировано записей: ${found}`)
            if (id % 4 === 0) {
              push('warning', name, 'Не удалось определить тип мероприятия у 1 записи')
            }
          }
          row.status = 'done'
          row.found = found
          row.message = values.classify ? 'Собрано и классифицировано' : 'Собрано'
        }
        setRows([...local])
        i += 1
        next()
      }, STEP_MS)
    }
    next()
  }

  const handleStop = () => {
    stopRequested.current = true
  }

  const finished = rows.filter((r) => r.status === 'done' || r.status === 'error').length
  const percent = rows.length ? Math.round((finished / rows.length) * 100) : 0
  const totalFound = rows.reduce((sum, r) => sum + r.found, 0)

  const rowColumns: TableColumnsType<SourceRow> = [
    {
      title: 'Источник',
      key: 'source',
      render: (_, r) => (
        <>
          <div>{r.source.owner}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {r.source.type}
          </Typography.Text>
        </>
      ),
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      width: 140,
      render: (s: SourceStatus) => (
        <Tag
          color={STATUS_VIEW[s].color}
          icon={s === 'running' ? <SyncOutlined spin /> : undefined}
        >
          {STATUS_VIEW[s].label}
        </Tag>
      ),
    },
    { title: 'Найдено', dataIndex: 'found', width: 90 },
    { title: 'Комментарий', dataIndex: 'message', ellipsis: true },
  ]

  const historyColumns: TableColumnsType<HistoryItem> = [
    { title: 'Запуск', dataIndex: 'startedAt', width: 150 },
    { title: 'Период', dataIndex: 'period', width: 210 },
    { title: 'Источников', dataIndex: 'sourcesCount', width: 110 },
    { title: 'Найдено', dataIndex: 'found', width: 90 },
    {
      title: 'Результат',
      dataIndex: 'status',
      render: (s: string) => (
        <Tag color={s === 'Успешно' ? 'success' : s === 'Остановлен' ? 'warning' : 'error'}>{s}</Tag>
      ),
    },
    {
      title: '',
      key: 'log',
      width: 100,
      render: (_, item) => (
        <Button size="small" onClick={() => setLogView(item)}>
          Журнал
        </Button>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        title="Макет: сбор имитируется на странице, подключение к парсеру на бэкенде будет добавлено позже."
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Параметры запуска">
            <Form<ParserParams>
              form={form}
              layout="vertical"
              disabled={running}
              requiredMark={false}
              initialValues={{
                period: quarterRange(0),
                mode: 'new',
                retries: 3,
                timeoutSec: 30,
                classify: true,
              }}
              onFinish={startRun}
            >
              <Form.Item
                name="period"
                label="Период публикаций"
                rules={[{ required: true, message: 'Укажите период' }]}
              >
                <DatePicker.RangePicker
                  style={{ width: '100%' }}
                  format="DD.MM.YYYY"
                  presets={PERIOD_PRESETS}
                />
              </Form.Item>

              <Form.Item
                label="Источники"
                required
                validateStatus={sourcesError ? 'error' : undefined}
                help={sourcesError ? 'Выберите хотя бы один источник' : undefined}
              >
                <div style={{ border: '1px solid #d0d7e0', borderRadius: 4, padding: 8 }}>
                  <Space style={{ marginBottom: 4 }} size={0}>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => {
                        setChecked(ALL_SOURCE_KEYS)
                        setSourcesError(false)
                      }}
                    >
                      Выбрать все
                    </Button>
                    <Button type="link" size="small" onClick={() => setChecked([])}>
                      Снять выбор
                    </Button>
                  </Space>
                  <Tree
                    checkable
                    defaultExpandAll
                    selectable={false}
                    treeData={treeData}
                    checkedKeys={checked}
                    onCheck={(keys) => {
                      setChecked(Array.isArray(keys) ? keys : keys.checked)
                      setSourcesError(false)
                    }}
                  />
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Выбрано источников: {selectedSources.length}
                </Typography.Text>
              </Form.Item>

              <Form.Item name="mode" label="Режим сбора">
                <Radio.Group>
                  <Space orientation="vertical">
                    <Radio value="new">Только новые публикации</Radio>
                    <Radio value="refresh">Обновить уже собранные</Radio>
                  </Space>
                </Radio.Group>
              </Form.Item>

              <Space size="large" wrap>
                <Form.Item name="retries" label="Повторов при ошибке">
                  <InputNumber min={0} max={5} />
                </Form.Item>
                <Form.Item name="timeoutSec" label="Таймаут запроса, с">
                  <InputNumber min={5} max={120} />
                </Form.Item>
              </Space>

              <Form.Item name="classify" label="Классификация после сбора" valuePropName="checked">
                <Switch checkedChildren="Да" unCheckedChildren="Нет" />
              </Form.Item>

              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<PlayCircleOutlined />}
                  loading={running}
                >
                  Запустить парсер
                </Button>
                {running && (
                  <Button danger icon={<StopOutlined />} onClick={handleStop} disabled={false}>
                    Остановить
                  </Button>
                )}
              </Space>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Card
            title="Ход выполнения"
            extra={rows.length > 0 && <Typography.Text type="secondary">Найдено: {totalFound}</Typography.Text>}
          >
            {rows.length === 0 ? (
              <Empty description="Запуск ещё не выполнялся. Задайте параметры и нажмите «Запустить парсер»" />
            ) : (
              <Space orientation="vertical" style={{ width: '100%' }}>
                <Progress percent={percent} status={running ? 'active' : undefined} />
                <Table<SourceRow>
                  rowKey={(r) => r.source.id}
                  size="small"
                  columns={rowColumns}
                  dataSource={rows}
                  pagination={false}
                />
              </Space>
            )}
          </Card>
          {logs.length > 0 && (
            <Card title="Журнал выполнения">
              <RunLog entries={logs} height={260} />
            </Card>
          )}
          </Space>
        </Col>
      </Row>

      <Card title="История запусков">
        <Table<HistoryItem>
          rowKey="key"
          size="small"
          columns={historyColumns}
          dataSource={history}
          pagination={{ pageSize: 5, showSizeChanger: false }}
        />
      </Card>

      <Drawer
        title={logView ? `Журнал запуска от ${logView.startedAt}` : ''}
        size="large"
        open={!!logView}
        onClose={() => setLogView(null)}
      >
        {logView && <RunLog entries={logView.logs} height={520} />}
      </Drawer>
    </Space>
  )
}

export default ParserTab

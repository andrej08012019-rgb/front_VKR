import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Drawer,
  Empty,
  Form,
  InputNumber,
  Modal,
  Progress,
  Row,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { PlayCircleOutlined, StopOutlined, SyncOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import RunLog from './RunLog'
import type { LogEntry, LogLevel } from './RunLog'
import { CHAMBERS } from '@/features/events/mock'

type ChamberStatus = 'pending' | 'running' | 'done' | 'error' | 'stopped'

interface ParserParams {
  period: [Dayjs, Dayjs]
  retries: number
  timeoutSec: number
}

interface ChamberRow {
  chamber: string
  status: ChamberStatus
  found: number
}

interface HistoryItem {
  key: number
  startedAt: string
  period: string
  chambersCount: number
  found: number
  status: string
  logs: LogEntry[]
}

const STATUS_VIEW: Record<ChamberStatus, { color: string; label: string }> = {
  pending: { color: 'default', label: 'Ожидает' },
  running: { color: 'processing', label: 'Идёт сбор' },
  done: { color: 'success', label: 'Готово' },
  error: { color: 'error', label: 'Ошибка' },
  stopped: { color: 'warning', label: 'Остановлено' },
}

// Макет: имитация сбора. Эта палата «недоступна», чтобы показать обработку ошибки.
const FAILING_CHAMBER = 'Общественная палата г. Тобольска'
// Палата, по которой за период ничего не найдено
const EMPTY_CHAMBER = 'Общественная палата г. Ишима'
const STEP_MS = 1100

const stamp = () => dayjs().format('DD.MM.YYYY HH:mm:ss')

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

const sampleLogs = (date: string, items: [LogLevel, string][]): LogEntry[] =>
  items.map(([level, message], i) => ({
    key: i,
    dateTime: `${date} 09:1${i}:0${i}`,
    level,
    message,
  }))

const INITIAL_HISTORY: HistoryItem[] = [
  {
    key: 2,
    startedAt: '01.10.2026 09:12',
    period: '01.07.2026 – 30.09.2026',
    chambersCount: 4,
    found: 64,
    status: 'Успешно',
    logs: sampleLogs('01.10.2026', [
      ['info', 'Запуск парсера. Палат: 4'],
      ['success', 'Общественная палата Тюменской области: найдено публикаций 12, новых 12'],
      ['warning', 'Общественная палата г. Тюмени: пропущено дублей 2'],
      ['info', 'Запуск завершён. Найдено: 64, ошибок: 0'],
    ]),
  },
  {
    key: 1,
    startedAt: '03.07.2026 10:40',
    period: '01.04.2026 – 30.06.2026',
    chambersCount: 4,
    found: 51,
    status: 'С ошибками',
    logs: sampleLogs('03.07.2026', [
      ['info', 'Запуск парсера. Палат: 4'],
      ['error', 'Общественная палата г. Тобольска: ресурс недоступен, палата пропущена'],
      ['warning', 'Общественная палата г. Ишима: публикации за указанный период не найдены'],
      ['info', 'Запуск завершён. Найдено: 51, ошибок: 1'],
    ]),
  },
]

const STORAGE_KEY = 'parser_params'

interface StoredParams {
  chambers: string[]
  period?: [string, string]
}

function readStored(): StoredParams {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { chambers: [] }
    const data = JSON.parse(raw) as StoredParams
    return {
      chambers: Array.isArray(data.chambers) ? data.chambers.filter((c) => CHAMBERS.includes(c)) : [],
      period: data.period,
    }
  } catch {
    return { chambers: [] }
  }
}

function writeStored(chambers: string[], period?: [Dayjs, Dayjs]) {
  try {
    const data: StoredParams = {
      chambers,
      period: period ? [period[0].format('YYYY-MM-DD'), period[1].format('YYYY-MM-DD')] : undefined,
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    /* хранилище недоступно: параметры просто не запомнятся */
  }
}

function ParserTab() {
  const [form] = Form.useForm<ParserParams>()
  const [stored] = useState(readStored)
  const [modal, modalHolder] = Modal.useModal()
  const [selected, setSelected] = useState<string[]>(stored.chambers)
  const [chambersError, setChambersError] = useState(false)
  const [rows, setRows] = useState<ChamberRow[]>([])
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

  // Запоминаем выбранные палаты, чтобы они не сбрасывались при переходе между вкладками
  useEffect(() => {
    writeStored(selected, form.getFieldValue('period'))
  }, [selected, form])

  const confirmRun = (values: ParserParams) => {
    if (selected.length === 0) {
      setChambersError(true)
      return
    }
    modal.confirm({
      title: 'Запустить сбор публикаций?',
      content: (
        <div>
          <div>
            Период: {values.period[0].format('DD.MM.YYYY')} – {values.period[1].format('DD.MM.YYYY')}
          </div>
          <div style={{ marginTop: 8 }}>Палаты ({selected.length}):</div>
          <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
            {selected.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      ),
      okText: 'Запустить',
      cancelText: 'Отмена',
      onOk: () => startRun(values),
    })
  }

  const finishRun = (local: ChamberRow[], stopped: boolean, runLogs: LogEntry[]) => {
    window.clearTimeout(timer.current)
    setRunning(false)
    const hasErrors = local.some((r) => r.status === 'error')
    setHistory((prev) => [
      {
        key: Date.now(),
        startedAt: startedAt.current,
        period: periodLabel.current,
        chambersCount: local.length,
        found: local.reduce((sum, r) => sum + r.found, 0),
        status: stopped ? 'Остановлен' : hasErrors ? 'С ошибками' : 'Успешно',
        logs: runLogs,
      },
      ...prev,
    ])
  }

  const startRun = (values: ParserParams) => {
    if (selected.length === 0) {
      setChambersError(true)
      return
    }
    setChambersError(false)

    const local: ChamberRow[] = selected.map((chamber) => ({
      chamber,
      status: 'pending',
      found: 0,
    }))

    // Журнал запуска: что нашли, что не нашли, какие были ошибки
    const runLogs: LogEntry[] = []
    const push = (level: LogLevel, message: string) => {
      runLogs.push({ key: runLogs.length, dateTime: stamp(), level, message })
      setLogs([...runLogs])
    }

    stopRequested.current = false
    startedAt.current = dayjs().format('DD.MM.YYYY HH:mm')
    periodLabel.current = `${values.period[0].format('DD.MM.YYYY')} – ${values.period[1].format('DD.MM.YYYY')}`
    setRows([...local])
    setRunning(true)
    push(
      'info',
      `Запуск парсера. Период: ${periodLabel.current}, палат: ${local.length}`,
    )

    let i = 0
    const next = () => {
      if (stopRequested.current) {
        local.forEach((r) => {
          if (r.status === 'pending' || r.status === 'running') r.status = 'stopped'
        })
        setRows([...local])
        push('warning', 'Запуск остановлен пользователем')
        finishRun(local, true, runLogs)
        return
      }
      if (i >= local.length) {
        const errors = local.filter((r) => r.status === 'error').length
        const found = local.reduce((sum, r) => sum + r.found, 0)
        push('info', `Запуск завершён. Найдено: ${found}, ошибок: ${errors}`)
        finishRun(local, false, runLogs)
        return
      }

      const row = local[i]
      const name = row.chamber
      row.status = 'running'
      setRows([...local])
      push('info', `${name}: начат сбор`)

      timer.current = window.setTimeout(() => {
        const n = CHAMBERS.indexOf(name) + 1
        if (name === FAILING_CHAMBER) {
          for (let attempt = 1; attempt <= values.retries; attempt++) {
            push(
              'warning',
              `${name}: попытка ${attempt} из ${values.retries}, ресурс недоступен (таймаут ${values.timeoutSec} с)`,
            )
          }
          push('error', `${name}: ресурс недоступен, палата пропущена`)
          row.status = 'error'
        } else if (name === EMPTY_CHAMBER) {
          push('warning', `${name}: публикации за указанный период не найдены`)
          row.status = 'done'
        } else {
          const found = 3 + ((n * 7) % 9)
          const dups = n % 3
          push('success', `${name}: найдено публикаций ${found}, новых ${found - dups}`)
          if (dups > 0) push('warning', `${name}: пропущено дублей ${dups}`)
          row.status = 'done'
          row.found = found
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

  const rowColumns: TableColumnsType<ChamberRow> = [
    { title: 'Палата', dataIndex: 'chamber' },
    {
      title: 'Статус',
      dataIndex: 'status',
      width: 140,
      render: (s: ChamberStatus) => (
        <Tag
          color={STATUS_VIEW[s].color}
          icon={s === 'running' ? <SyncOutlined spin /> : undefined}
        >
          {STATUS_VIEW[s].label}
        </Tag>
      ),
    },
    { title: 'Найдено', dataIndex: 'found', width: 90 },
  ]

  const historyColumns: TableColumnsType<HistoryItem> = [
    { title: 'Запуск', dataIndex: 'startedAt', width: 150 },
    { title: 'Период', dataIndex: 'period', width: 210 },
    { title: 'Палат', dataIndex: 'chambersCount', width: 110 },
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
      {modalHolder}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Параметры запуска">
            <Form<ParserParams>
              form={form}
              layout="vertical"
              disabled={running}
              requiredMark={false}
              initialValues={{
                period: stored.period
                  ? [dayjs(stored.period[0]), dayjs(stored.period[1])]
                  : quarterRange(0),
                retries: 3,
                timeoutSec: 30,
              }}
              onFinish={confirmRun}
              onValuesChange={(changed, all) => {
                if (changed.period) writeStored(selected, all.period)
              }}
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
                label="Общественные палаты"
                required
                validateStatus={chambersError ? 'error' : undefined}
                help={chambersError ? 'Выберите хотя бы одну палату' : undefined}
              >
                <div style={{ border: '1px solid #d0d7e0', borderRadius: 4, padding: 8 }}>
                  <Space style={{ marginBottom: 4 }} size={0}>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => {
                        setSelected(CHAMBERS)
                        setChambersError(false)
                      }}
                    >
                      Выбрать все
                    </Button>
                    <Button type="link" size="small" onClick={() => setSelected([])}>
                      Снять выбор
                    </Button>
                  </Space>
                  <Checkbox.Group
                    value={selected}
                    onChange={(v) => {
                      setSelected(v as string[])
                      setChambersError(false)
                    }}
                  >
                    <Space orientation="vertical">
                      {CHAMBERS.map((c) => (
                        <Checkbox key={c} value={c}>
                          {c}
                        </Checkbox>
                      ))}
                    </Space>
                  </Checkbox.Group>
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Выбрано палат: {selected.length}
                </Typography.Text>
              </Form.Item>

              <Space size="large" wrap>
                <Form.Item name="retries" label="Повторов при ошибке">
                  <InputNumber min={0} max={5} disabled />
                </Form.Item>
                <Form.Item name="timeoutSec" label="Таймаут запроса, с">
                  <InputNumber min={5} max={120} disabled />
                </Form.Item>
              </Space>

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
                <Table<ChamberRow>
                  rowKey="chamber"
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

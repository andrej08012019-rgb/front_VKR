import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  InputNumber,
  Progress,
  Row,
  Space,
  Tag,
  Typography,
  message,
} from 'antd'
import { PlayCircleOutlined, SyncOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { ApiError } from '@/api/client'
import { getParserStatus, startParse } from '@/api/parser'
import type { ParserStatus } from '@/api/parser'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import RunLog from './RunLog'
import type { LogEntry } from './RunLog'

const POLL_MS = 1500
// Сколько опросов ждать смены состояния, если бэкенд не отдаёт номер запуска
const STALE_TICKS = 10

interface FormValues {
  period: [Dayjs, Dayjs]
}

interface RunMarker {
  startedAt: string | null
  finishedAt: string | null
}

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

const isRunning = (s: ParserStatus | null) => !!s?.startedAt && !s.finishedAt
const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Ошибка запроса')

const toEntries = (s: ParserStatus, source: string): LogEntry[] =>
  s.logs.map((l) => ({ key: 0, time: l.datetime, level: l.level, source, message: l.message }))

function ParserTab() {
  const { data: dicts, loading: dictsLoading, nameOf } = useDictionaries()
  const [form] = Form.useForm<FormValues>()

  const [selected, setSelected] = useState<number[]>([])
  const [selectError, setSelectError] = useState(false)

  const [status, setStatus] = useState<ParserStatus | null>(null)
  const [collected, setCollected] = useState<LogEntry[]>([]) // журналы завершённых палат
  const [currentLogs, setCurrentLogs] = useState<LogEntry[]>([]) // журнал палаты в работе
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [polling, setPolling] = useState(false)
  const [total, setTotal] = useState(0)
  const [done, setDone] = useState(0)
  const [currentChamber, setCurrentChamber] = useState<number | null>(null)

  // Палаты запускаются по очереди: бэкенд принимает одну палату за запуск.
  // Всё, что читает опрос, лежит в ref, чтобы не зависеть от устаревших значений.
  const queue = useRef<number[]>([])
  const params = useRef({ dateFrom: '', dateTo: '' })
  const currentChamberRef = useRef<number | null>(null)
  const runIdRef = useRef<number | null>(null)
  const prev = useRef<RunMarker>({ startedAt: null, finishedAt: null })
  const sawRunning = useRef(false)
  const stale = useRef(0)
  const advancing = useRef(false)
  const initialized = useRef(false)
  const nameOfRef = useRef(nameOf)

  useEffect(() => {
    nameOfRef.current = nameOf
  }, [nameOf])

  // При открытии вкладки узнаём, не идёт ли уже сбор, и показываем прошлый запуск
  useEffect(() => {
    if (dictsLoading || initialized.current) return
    initialized.current = true
    getParserStatus()
      .then((s) => {
        setStatus(s)
        prev.current = { startedAt: s.startedAt, finishedAt: s.finishedAt }
        const entries = toEntries(s, nameOfRef.current('chambers', s.chamber))
        if (isRunning(s)) {
          currentChamberRef.current = s.chamber
          setCurrentChamber(s.chamber)
          runIdRef.current = s.id
          sawRunning.current = true
          setTotal(1)
          setCurrentLogs(entries)
          setBusy(true)
          setPolling(true)
        } else if (s.finishedAt) {
          setCollected(entries)
        }
      })
      .catch((e: unknown) => setError(errorText(e)))
  }, [dictsLoading])

  // Запускает следующую палату из очереди. false, если запуск не удался.
  const startNext = async (): Promise<boolean> => {
    const id = queue.current.shift()
    if (id === undefined) return false
    currentChamberRef.current = id
    setCurrentChamber(id)
    setCurrentLogs([])
    sawRunning.current = false
    stale.current = 0
    runIdRef.current = null
    try {
      const res = await startParse({ chamberId: id, ...params.current })
      runIdRef.current = res?.id ?? null
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        message.info('Парсер уже запущен, дожидаюсь завершения')
      } else {
        message.error(errorText(e))
        queue.current = []
        setBusy(false)
        setPolling(false)
        return false
      }
    }
    setPolling(true)
    return true
  }

  const tick = async () => {
    if (advancing.current) return
    try {
      const s = await getParserStatus()
      setStatus(s)
      setError(null)

      const running = isRunning(s)
      if (running) sawRunning.current = true

      // Это состояние нашего запуска, а не прошлого?
      const sameAsPrev =
        s.startedAt === prev.current.startedAt && s.finishedAt === prev.current.finishedAt
      const mine =
        s.id != null && runIdRef.current != null
          ? s.id === runIdRef.current
          : running || sawRunning.current || !sameAsPrev || ++stale.current > STALE_TICKS
      if (!mine) return

      const entries = toEntries(s, nameOfRef.current('chambers', currentChamberRef.current))
      setCurrentLogs(entries)
      if (!s.finishedAt) return

      // Палата завершена: сохраняем её журнал и запускаем следующую
      advancing.current = true
      try {
        setCollected((c) => [...c, ...entries])
        setCurrentLogs([])
        setDone((n) => n + 1)
        prev.current = { startedAt: s.startedAt, finishedAt: s.finishedAt }
        if (queue.current.length === 0 || !(await startNext())) {
          setPolling(false)
          setBusy(false)
        }
      } finally {
        advancing.current = false
      }
    } catch (e) {
      setError(errorText(e))
    }
  }

  useEffect(() => {
    if (!polling) return
    const timer = window.setInterval(() => {
      void tick()
    }, POLL_MS)
    return () => window.clearInterval(timer)
    // tick берёт всё из ref, поэтому опрос перезапускается только при включении и выключении
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polling])

  const handleStart = async (values: FormValues) => {
    if (selected.length === 0) {
      setSelectError(true)
      return
    }
    queue.current = [...selected]
    params.current = {
      dateFrom: values.period[0].format('YYYY-MM-DD'),
      dateTo: values.period[1].format('YYYY-MM-DD'),
    }
    prev.current = { startedAt: status?.startedAt ?? null, finishedAt: status?.finishedAt ?? null }
    setCollected([])
    setTotal(selected.length)
    setDone(0)
    setBusy(true)
    await startNext()
  }

  const chambers = dicts?.chambers ?? []
  const allLogs = [...collected, ...currentLogs].map((e, i) => ({ ...e, key: i }))
  const hasRun = busy || allLogs.length > 0 || !!status?.startedAt
  const stage = status?.status && status.status !== 'running' ? status.status : null
  const percent = total ? Math.round((done / total) * 100) : 0

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      {error && (
        <Alert
          type="error"
          showIcon
          title="Не удалось связаться с парсером"
          description={error}
          action={
            <Button size="small" onClick={() => setPolling(true)}>
              Повторить
            </Button>
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Параметры запуска">
            <Form<FormValues>
              form={form}
              layout="vertical"
              disabled={busy}
              requiredMark={false}
              initialValues={{ period: quarterRange(0) }}
              onFinish={handleStart}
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
                validateStatus={selectError ? 'error' : undefined}
                help={selectError ? 'Выберите хотя бы одну палату' : undefined}
                extra="Палаты обрабатываются по очереди, по одной за запуск."
              >
                <div style={{ border: '1px solid #d0d7e0', borderRadius: 4, padding: 8 }}>
                  <Space size={0} style={{ marginBottom: 4 }}>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => {
                        setSelected(chambers.map((c) => c.id))
                        setSelectError(false)
                      }}
                    >
                      Выбрать все
                    </Button>
                    <Button type="link" size="small" onClick={() => setSelected([])}>
                      Снять выбор
                    </Button>
                  </Space>
                  <div style={{ maxHeight: 260, overflowY: 'auto', padding: '4px 8px' }}>
                    <Checkbox.Group
                      value={selected}
                      options={chambers.map((c) => ({ value: c.id, label: c.name }))}
                      style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                      onChange={(v) => {
                        setSelected(v as number[])
                        setSelectError(false)
                      }}
                    />
                    {!dictsLoading && chambers.length === 0 && (
                      <Typography.Text type="secondary">Список палат не загружен</Typography.Text>
                    )}
                  </div>
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Выбрано палат: {selected.length}
                </Typography.Text>
              </Form.Item>

              {/* Пока недоступны: бэкенд их не принимает, значения задаются на сервере */}
              <Space size="large" wrap>
                <Form.Item label="Повторов при ошибке">
                  <InputNumber disabled value={3} />
                </Form.Item>
                <Form.Item label="Таймаут запроса, с">
                  <InputNumber disabled value={30} />
                </Form.Item>
              </Space>
              <div style={{ marginBottom: 16 }}>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Эти параметры пока недоступны и задаются на сервере.
                </Typography.Text>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                icon={<PlayCircleOutlined />}
                loading={busy}
              >
                Запустить парсер
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card title="Ход выполнения">
            {!hasRun ? (
              <Empty description="Запусков ещё не было. Выберите палаты и период и нажмите «Запустить парсер»" />
            ) : (
              <Space orientation="vertical" style={{ width: '100%' }}>
                {total > 0 && <Progress percent={percent} status={busy ? 'active' : undefined} />}
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Состояние">
                    {busy ? (
                      <Tag color="processing" icon={<SyncOutlined spin />}>
                        Идёт сбор
                      </Tag>
                    ) : (
                      <Tag color="success">Завершён</Tag>
                    )}
                    {stage && <Typography.Text type="secondary">{stage}</Typography.Text>}
                  </Descriptions.Item>
                  {busy && total > 0 && (
                    <Descriptions.Item label="Палата">
                      {Math.min(done + 1, total)} из {total}: {nameOf('chambers', currentChamber)}
                    </Descriptions.Item>
                  )}
                  <Descriptions.Item label="Период">
                    {status?.dateFrom && status?.dateTo
                      ? `${dayjs(status.dateFrom).format('DD.MM.YYYY')} – ${dayjs(status.dateTo).format('DD.MM.YYYY')}`
                      : '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Запущен">{status?.startedAt ?? '—'}</Descriptions.Item>
                  <Descriptions.Item label="Завершён">{status?.finishedAt ?? '—'}</Descriptions.Item>
                </Descriptions>
              </Space>
            )}
          </Card>
        </Col>
      </Row>

      {allLogs.length > 0 && (
        <Card title="Журнал выполнения">
          <RunLog entries={allLogs} height={360} />
        </Card>
      )}
    </Space>
  )
}

export default ParserTab

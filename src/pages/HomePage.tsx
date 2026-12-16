import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Col, Progress, Row, Space, Statistic, Typography } from 'antd'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { getStats } from '@/api/stats'
import type { Stats } from '@/api/stats'
import { useApi } from '@/hooks/useApi'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import LatestEvents from '@/features/events/LatestEvents'
import { BLUE, NAVY } from '@/theme'

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const CHAMBER_COLORS = [BLUE, '#2a7f62', '#b7791f', '#7a4fa0']

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string
  value: number
  icon: ReactNode
  color: string
}) {
  return (
    <Card styles={{ body: { display: 'flex', alignItems: 'center', gap: 16 } }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 8,
          background: `${color}1a`,
          color,
          fontSize: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <Statistic title={title} value={value} />
    </Card>
  )
}

const NO_STATS: Stats = {
  total: 0,
  thisYear: 0,
  lastMonth: 0,
  byChamber: [],
  byMonth: Array(12).fill(0),
}

function HomePage() {
  const year = dayjs().year()
  const { nameOf } = useDictionaries()
  const { data, error } = useApi(getStats, 'stats')
  const stats = data ?? NO_STATS

  const byChamber: [string, number][] = stats.byChamber.map((b) => [
    nameOf('chambers', b.chamber),
    b.count,
  ])
  const byMonth = stats.byMonth
  const maxMonth = Math.max(...byMonth, 1)

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {error && <Alert type="error" showIcon title="Не удалось загрузить статистику" description={error} />}
      {/* Приветственный блок */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '36px 40px',
          borderRadius: 8,
          color: '#fff',
          background: `linear-gradient(135deg, ${NAVY} 0%, ${BLUE} 100%)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -60,
            top: -80,
            width: 280,
            height: 280,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 120,
            bottom: -110,
            width: 200,
            height: 200,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.05)',
          }}
        />
        <Typography.Title level={2} style={{ color: '#fff', margin: 0 }}>
          Медиаактивность общественных палат Тюменской области
        </Typography.Title>
        <Typography.Paragraph style={{ color: 'rgba(255,255,255,0.8)', margin: '12px 0 24px' }}>
          Мероприятия, показатели и отчёты по палатам в одном месте
        </Typography.Paragraph>
        <Space wrap>
          <Link to="/report">
            <Button size="large" icon={<FileTextOutlined />}>
              Сформировать отчёт
            </Button>
          </Link>
          <Link to="/events">
            <Button size="large" ghost icon={<CalendarOutlined />}>
              Все мероприятия
            </Button>
          </Link>
        </Space>
      </div>

      {/* Показатели */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Всего мероприятий" value={stats.total} icon={<CalendarOutlined />} color={BLUE} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title={`За ${year} год`} value={stats.thisYear} icon={<ThunderboltOutlined />} color="#2a7f62" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="За последние 30 дней" value={stats.lastMonth} icon={<ClockCircleOutlined />} color="#b7791f" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Палат" value={byChamber.length} icon={<TeamOutlined />} color="#7a4fa0" />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <LatestEvents />
        </Col>

        <Col xs={24} lg={10}>
          <Card title="Мероприятия по палатам" style={{ height: '100%' }}>
            <Space orientation="vertical" style={{ width: '100%' }}>
              {byChamber.map(([name, count], i) => (
                <div key={name}>
                  <Typography.Text>{name}</Typography.Text>
                  <Progress
                    percent={stats.total ? Math.round((count / stats.total) * 100) : 0}
                    format={() => count}
                    strokeColor={CHAMBER_COLORS[i % CHAMBER_COLORS.length]}
                  />
                </div>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Активность по месяцам */}
      <Card title={`Активность по месяцам, ${year}`}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          {byMonth.map((n, i) => (
            <div key={MONTHS[i]} style={{ flex: 1, textAlign: 'center' }}>
              <div
                style={{
                  height: 130,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                }}
              >
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {n || ''}
                </Typography.Text>
                <div
                  title={`${MONTHS[i]}: ${n}`}
                  style={{
                    width: '100%',
                    maxWidth: 44,
                    height: n ? Math.max(6, Math.round((n / maxMonth) * 100)) : 3,
                    background: n ? BLUE : '#e1e6ec',
                    borderRadius: '4px 4px 0 0',
                  }}
                />
              </div>
              <Typography.Text style={{ fontSize: 12 }}>{MONTHS[i]}</Typography.Text>
            </div>
          ))}
        </div>
      </Card>
    </Space>
  )
}

export default HomePage
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Col, Progress, Row, Space, Statistic, Typography } from 'antd'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import LatestEvents from '@/features/events/LatestEvents'
import { EVENTS } from '@/features/events/mock'
import { BLUE, GOLD, GOLD_LIGHT, GRID_BG, NAVY } from '@/theme'

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const CHAMBER_COLORS = [BLUE, '#2a6f5c', GOLD, '#5b6b7f']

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
          borderRadius: 2,
          border: `1px solid ${color}40`,
          background: `${color}14`,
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

function HomePage() {
  const year = dayjs().year()
  const thisYear = EVENTS.filter((e) => dayjs(e.date).year() === year).length
  const lastMonth = EVENTS.filter((e) => dayjs(e.date).isAfter(dayjs().subtract(30, 'day'))).length

  const byChamber = Object.entries(
    EVENTS.reduce<Record<string, number>>((acc, e) => {
      acc[e.chamber] = (acc[e.chamber] ?? 0) + 1
      return acc
    }, {}),
  )

  const byMonth = MONTHS.map(
    (_, m) =>
      EVENTS.filter((e) => {
        const d = dayjs(e.date)
        return d.year() === year && d.month() === m
      }).length,
  )
  const maxMonth = Math.max(...byMonth, 1)

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {/* Приветственный блок */}
      <div
        style={{
          padding: '36px 40px',
          borderLeft: `4px solid ${GOLD_LIGHT}`,
          color: '#fff',
          background: NAVY,
          backgroundImage: GRID_BG,
        }}
      >
        <div
          style={{
            color: GOLD_LIGHT,
            fontSize: 12,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
            marginBottom: 10,
          }}
        >
          Информационная система
        </div>
        <Typography.Title level={2} style={{ color: '#fff', margin: 0, maxWidth: 760 }}>
          Медиаактивность общественных палат Тюменской области
        </Typography.Title>
        <Typography.Paragraph style={{ color: 'rgba(255,255,255,0.78)', margin: '12px 0 24px' }}>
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
          <StatCard title="Всего мероприятий" value={EVENTS.length} icon={<CalendarOutlined />} color={BLUE} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title={`За ${year} год`} value={thisYear} icon={<ThunderboltOutlined />} color="#2a6f5c" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="За последние 30 дней" value={lastMonth} icon={<ClockCircleOutlined />} color={GOLD} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard title="Палат" value={byChamber.length} icon={<TeamOutlined />} color="#5b6b7f" />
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
                    percent={Math.round((count / EVENTS.length) * 100)}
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
                    borderRadius: '2px 2px 0 0',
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
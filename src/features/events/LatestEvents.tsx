import { Link } from 'react-router-dom'
import { Card, List, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { BLUE } from '@/theme'
import { EVENTS } from './mock'

const latest = [...EVENTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)

function LatestEvents() {
  return (
    <Card title="Последние мероприятия" extra={<Link to="/events">Все мероприятия →</Link>}>
      <List
        dataSource={latest}
        renderItem={(event) => {
          const d = dayjs(event.date)
          return (
            <List.Item style={{ gap: 16, justifyContent: 'flex-start' }}>
              <div
                style={{
                  width: 56,
                  padding: '6px 0',
                  textAlign: 'center',
                  borderRadius: 2,
                  border: '1px solid #d6e0ec',
                  background: '#eef2f6',
                  color: BLUE,
                  lineHeight: 1.2,
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 22, fontWeight: 600 }}>{d.format('DD')}</div>
                <div style={{ fontSize: 12, textTransform: 'uppercase' }}>{d.format('MMM')}</div>
              </div>
              <div>
                <Typography.Text strong>{event.title}</Typography.Text>
                <div style={{ marginTop: 4 }}>
                  <Tag color="blue">{event.eventKind}</Tag>
                  <Tag>{event.chamber}</Tag>
                </div>
              </div>
            </List.Item>
          )
        }}
      />
    </Card>
  )
}

export default LatestEvents
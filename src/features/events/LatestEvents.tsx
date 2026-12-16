import { Link } from 'react-router-dom'
import { Alert, Card, List, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { getLatestEvents } from '@/api/events'
import { useApi } from '@/hooks/useApi'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import { BLUE } from '@/theme'

function LatestEvents() {
  const { nameOf } = useDictionaries()
  const { data, loading, error } = useApi(() => getLatestEvents(5), 'latest-events')

  return (
    <Card title="Последние мероприятия" extra={<Link to="/events">Все мероприятия →</Link>}>
      {error && <Alert type="error" showIcon title="Не удалось загрузить мероприятия" description={error} />}
      <List
        loading={loading}
        dataSource={data ?? []}
        renderItem={(event) => {
          const d = dayjs(event.date)
          return (
            <List.Item style={{ gap: 16, justifyContent: 'flex-start' }}>
              <div
                style={{
                  width: 56,
                  padding: '6px 0',
                  textAlign: 'center',
                  borderRadius: 6,
                  background: '#eaf0f7',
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
                  <Tag color="blue">{nameOf('eventKinds', event.eventKind)}</Tag>
                  <Tag>{nameOf('chambers', event.chamber)}</Tag>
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

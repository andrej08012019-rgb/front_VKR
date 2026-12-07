import { useMemo, useState } from 'react'
import { DatePicker, Empty, List, Pagination, Space, Tag, Typography } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { EVENTS } from './mock'

const PAGE_SIZE = 5

type Period = [Dayjs | null, Dayjs | null] | null

function EventsSection() {
  const [period, setPeriod] = useState<Period>(null)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const [from, to] = period ?? [null, null]
    return EVENTS.filter((e) => {
      const d = dayjs(e.date)
      if (from && d.isBefore(from.startOf('day'))) return false
      if (to && d.isAfter(to.endOf('day'))) return false
      return true
    }).sort((a, b) => b.date.localeCompare(a.date))
  }, [period])

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Space>
        <Typography.Text>Период:</Typography.Text>
        <DatePicker.RangePicker
          format="DD.MM.YYYY"
          onChange={(value) => {
            setPeriod(value)
            setPage(1)
          }}
        />
      </Space>

      <List
        bordered
        style={{ background: '#fff' }}
        dataSource={pageItems}
        locale={{ emptyText: <Empty description="Мероприятий за выбранный период нет" /> }}
        renderItem={(event) => (
          <List.Item>
            <List.Item.Meta
              title={event.title}
              description={
                <>
                  <div>{event.description}</div>
                  <Tag style={{ marginTop: 8 }}>{event.chamber}</Tag>
                  <Tag>{event.place}</Tag>
                </>
              }
            />
            <Typography.Text type="secondary">
              {dayjs(event.date).format('DD.MM.YYYY')}
            </Typography.Text>
          </List.Item>
        )}
      />

      <Pagination
        align="center"
        current={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
        showSizeChanger={false}
        onChange={setPage}
      />
    </Space>
  )
}

export default EventsSection

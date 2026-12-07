import { Typography } from 'antd'
import EventsSection from '@/features/events/EventsSection'

function EventsPage() {
  return (
    <>
      <Typography.Title level={2}>Перечень мероприятий</Typography.Title>
      <EventsSection />
    </>
  )
}

export default EventsPage

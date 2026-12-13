import PageHeader from '@/components/PageHeader'
import EventsSection from '@/features/events/EventsSection'

function EventsPage() {
  return (
    <>
      <PageHeader
        title="Мероприятия"
        description="Реестр мероприятий общественных палат с поиском и фильтрами."
      />
      <EventsSection />
    </>
  )
}

export default EventsPage

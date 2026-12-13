import { Tabs } from 'antd'
import PageHeader from '@/components/PageHeader'
import { DatabaseOutlined, RobotOutlined } from '@ant-design/icons'
import AdminEventsTab from '@/features/admin/AdminEventsTab'
import ParserTab from '@/features/admin/ParserTab'

function AdminPage() {
  return (
    <>
      <PageHeader
        title="Администрирование"
        description="Проверка и правка собранных данных, запуск сбора публикаций."
      />
      <Tabs
        items={[
          {
            key: 'events',
            label: 'Мероприятия',
            icon: <DatabaseOutlined />,
            children: <AdminEventsTab />,
          },
          {
            key: 'parser',
            label: 'Запуск парсера',
            icon: <RobotOutlined />,
            children: <ParserTab />,
          },
        ]}
      />
    </>
  )
}

export default AdminPage

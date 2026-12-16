import { Tabs, Typography } from 'antd'
import { DatabaseOutlined, RobotOutlined } from '@ant-design/icons'
import AdminEventsTab from '@/features/admin/AdminEventsTab'
import ParserTab from '@/features/admin/ParserTab'

function AdminPage() {
  return (
    <>
      <Typography.Title level={2} style={{ marginBottom: 4 }}>
        Администрирование
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Проверка и правка собранных данных, запуск сбора публикаций.
      </Typography.Paragraph>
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

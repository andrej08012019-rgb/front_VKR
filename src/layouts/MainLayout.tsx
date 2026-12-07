import { Link, Outlet, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography } from 'antd'
import { BankOutlined } from '@ant-design/icons'

const { Header, Content, Footer } = Layout

const menuItems = [
  { key: '/', label: <Link to="/">Главная</Link> },
  { key: '/events', label: <Link to="/events">Мероприятия</Link> },
  { key: '/report', label: <Link to="/report">Формирование отчёта</Link> },
]

function MainLayout() {
  const { pathname } = useLocation()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BankOutlined style={{ color: '#fff', fontSize: 24 }} />
          <Typography.Text strong style={{ color: '#fff', fontSize: 16, whiteSpace: 'nowrap' }}>
            Медиаактивность общественных палат
          </Typography.Text>
        </Link>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[pathname.startsWith('/report') ? '/report' : pathname]}
          items={menuItems}
          style={{ flex: 1, minWidth: 0 }}
        />
      </Header>

      <Content style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: 24 }}>
        <Outlet />
      </Content>

      <Footer style={{ textAlign: 'center', color: '#7a8594' }}>
        Общественные палаты Тюменской области · Мониторинг медиаактивности
      </Footer>
    </Layout>
  )
}

export default MainLayout
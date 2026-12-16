import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button, Layout, Menu, Space, Typography } from 'antd'
import { BankOutlined, LoginOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons'
import { useAuth } from '@/features/auth/AuthContext'

const { Header, Content, Footer } = Layout

const baseItems = [
  { key: '/', label: <Link to="/">Главная</Link> },
  { key: '/events', label: <Link to="/events">Мероприятия</Link> },
  { key: '/report', label: <Link to="/report">Формирование отчёта</Link> },
]

const adminItem = { key: '/admin', label: <Link to="/admin">Администрирование</Link> }

function MainLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  const selected = pathname.startsWith('/report')
    ? '/report'
    : pathname.startsWith('/admin')
      ? '/admin'
      : pathname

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
          selectedKeys={[selected]}
          items={user ? [...baseItems, adminItem] : baseItems}
          style={{ flex: 1, minWidth: 0 }}
        />
        {user ? (
          <Space size="middle">
            <Typography.Text style={{ color: '#fff' }}>
              <UserOutlined /> {user}
            </Typography.Text>
            <Button ghost icon={<LogoutOutlined />} onClick={logout}>
              Выйти
            </Button>
          </Space>
        ) : (
          <Link to="/login">
            <Button ghost icon={<LoginOutlined />}>
              Войти
            </Button>
          </Link>
        )}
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

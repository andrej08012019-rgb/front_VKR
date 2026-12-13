import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button, Layout, Menu, Space, Typography } from 'antd'
import { BankOutlined, LoginOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons'
import { useAuth } from '@/features/auth/AuthContext'
import { GOLD_LIGHT } from '@/theme'

const { Content } = Layout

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
      <div className="site-stripe" />

      <header className="site-header">
        <div
          className="site-inner"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            minHeight: 76,
          }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 46,
                height: 46,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: `1px solid ${GOLD_LIGHT}`,
                color: GOLD_LIGHT,
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              <BankOutlined />
            </div>
            <div style={{ lineHeight: 1.25 }}>
              <div
                style={{
                  color: GOLD_LIGHT,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  textTransform: 'uppercase',
                }}
              >
                Мониторинг медиаактивности
              </div>
              <div
                className="serif"
                style={{ color: '#fff', fontSize: 18, fontWeight: 700, marginTop: 2 }}
              >
                Общественные палаты Тюменской области
              </div>
            </div>
          </Link>

          {user ? (
            <Space size="middle">
              <Typography.Text style={{ color: 'rgba(255,255,255,0.85)' }}>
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
        </div>
      </header>

      <nav className="site-nav" aria-label="Основная навигация">
        <div className="site-inner">
          <Menu
            theme="dark"
            mode="horizontal"
            selectedKeys={[selected]}
            items={user ? [...baseItems, adminItem] : baseItems}
            style={{ borderBottom: 0, minWidth: 0 }}
          />
        </div>
      </nav>

      <Content style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '24px 24px 8px' }}>
        <Outlet />
      </Content>

      <footer className="site-footer">
        <div
          className="site-inner"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 8,
            padding: '20px 24px',
          }}
        >
          <span>Общественные палаты Тюменской области</span>
          <span>Мониторинг медиаактивности · Служебная информационная система</span>
        </div>
      </footer>
    </Layout>
  )
}

export default MainLayout

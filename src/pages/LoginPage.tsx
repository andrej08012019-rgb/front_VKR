import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Col, Form, Grid, Input, Row, Typography } from 'antd'
import { BankOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'
import { useAuth } from '@/features/auth/AuthContext'
import { NAVY } from '@/theme'

interface LoginValues {
  login: string
  password: string
}

const MUTED = 'rgba(255,255,255,0.72)'
const HAIRLINE = 'rgba(255,255,255,0.18)'

function LoginPage() {
  const { user, expired, login } = useAuth()
  const [failed, setFailed] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/admin'

  if (user) return <Navigate to={from} replace />

  const handleFinish = async (values: LoginValues) => {
    setSubmitting(true)
    setServerError(null)
    try {
      if (await login(values.login, values.password)) {
        navigate(from, { replace: true })
      } else {
        setFailed(true)
      }
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Не удалось выполнить вход')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Row style={{ minHeight: '100vh', background: '#fff' }}>
      {/* Левая панель: назначение системы */}
      <Col xs={0} md={10} lg={11} style={{ background: NAVY }}>
        <div
          style={{
            minHeight: '100vh',
            padding: '48px 56px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            color: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BankOutlined style={{ fontSize: 24 }} />
            <span style={{ fontSize: 16, fontWeight: 600 }}>Общественные палаты Тюменской области</span>
          </div>

          <div style={{ maxWidth: 460 }}>
            <Typography.Title
              level={1}
              style={{ color: '#fff', fontSize: 34, lineHeight: 1.25, margin: 0, fontWeight: 600 }}
            >
              Мониторинг медиаактивности общественных палат
            </Typography.Title>
            <Typography.Paragraph
              style={{ color: MUTED, fontSize: 16, lineHeight: 1.6, margin: '20px 0 0' }}
            >
              Сбор публикаций палат, классификация мероприятий, проверка данных и формирование
              квартальных и годовых отчётов в одной системе.
            </Typography.Paragraph>
          </div>

          <div
            style={{
              borderTop: `1px solid ${HAIRLINE}`,
              paddingTop: 16,
              color: MUTED,
              fontSize: 13,
            }}
          >
            Аппарат Общественной палаты Тюменской области
          </div>
        </div>
      </Col>

      {/* Правая часть: форма входа */}
      <Col
        xs={24}
        md={14}
        lg={13}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      >
        <div style={{ width: '100%', maxWidth: 380 }}>
          {!screens.md && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
              <BankOutlined style={{ fontSize: 22, color: NAVY }} />
              <span style={{ fontWeight: 600, color: NAVY }}>
                Общественные палаты Тюменской области
              </span>
            </div>
          )}

          <Typography.Title level={2} style={{ margin: 0 }}>
            Вход в систему
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ margin: '8px 0 28px' }}>
            Доступ предоставляется сотрудникам аппарата. Введите учётные данные.
          </Typography.Paragraph>

          {expired && !failed && !serverError && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 20 }}
              title="Сеанс завершён из-за бездействия. Войдите снова."
            />
          )}
          {serverError && (
            <Alert type="error" showIcon style={{ marginBottom: 20 }} title={serverError} />
          )}
          {failed && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 20 }}
              title="Неверный логин или пароль"
            />
          )}

          <Form<LoginValues>
            layout="vertical"
            size="large"
            requiredMark={false}
            onFinish={handleFinish}
            onChange={() => {
              setFailed(false)
              setServerError(null)
            }}
          >
            <Form.Item
              name="login"
              label="Логин"
              rules={[{ required: true, message: 'Введите логин' }]}
            >
              <Input prefix={<UserOutlined />} autoComplete="username" autoFocus />
            </Form.Item>
            <Form.Item
              name="password"
              label="Пароль"
              rules={[{ required: true, message: 'Введите пароль' }]}
            >
              <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={submitting} style={{ marginTop: 8 }}>
              Войти
            </Button>
          </Form>

          <div
            style={{
              marginTop: 32,
              paddingTop: 16,
              borderTop: '1px solid #e1e6ec',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 16,
              fontSize: 13,
            }}
          >
            <Typography.Text type="secondary">
              Проблемы со входом? Обратитесь к администратору системы.
            </Typography.Text>
            <Link to="/" style={{ whiteSpace: 'nowrap' }}>
              На главную
            </Link>
          </div>
        </div>
      </Col>
    </Row>
  )
}

export default LoginPage

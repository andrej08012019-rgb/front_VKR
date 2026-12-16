import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuth } from './AuthContext'

// Оборачивает маршруты, доступные только после входа
function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  // Пока сервер не ответил, вошёл ли пользователь, на вход не отправляем
  if (loading) return <Spin size="large" style={{ display: 'block', margin: 96 }} />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export default RequireAuth

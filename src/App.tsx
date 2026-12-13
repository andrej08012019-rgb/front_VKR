import { Route, Routes } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import RequireAuth from '@/features/auth/RequireAuth'
import HomePage from '@/pages/HomePage'
import EventsPage from '@/pages/EventsPage'
import ReportPage from '@/pages/ReportPage'
import ReportPreviewPage from '@/pages/ReportPreviewPage'
import LoginPage from '@/pages/LoginPage'
import AdminPage from '@/pages/AdminPage'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/report/preview" element={<ReportPreviewPage />} />
        {/* Страницы только для вошедших пользователей */}
        <Route element={<RequireAuth />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App

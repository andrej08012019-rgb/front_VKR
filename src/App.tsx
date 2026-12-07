import { Route, Routes } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import HomePage from '@/pages/HomePage'
import EventsPage from '@/pages/EventsPage'
import ReportPage from '@/pages/ReportPage'
import ReportPreviewPage from '@/pages/ReportPreviewPage'

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/report/preview" element={<ReportPreviewPage />} />
      </Route>
    </Routes>
  )
}

export default App
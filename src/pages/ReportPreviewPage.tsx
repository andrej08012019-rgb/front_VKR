import { Navigate, useLocation } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import ReportPreview from '@/features/report/ReportPreview'
import type { ReportParams } from '@/features/report/types'

function ReportPreviewPage() {
  const params = useLocation().state as ReportParams | null

  // Если зашли по прямой ссылке без параметров — возвращаем к форме
  if (!params) return <Navigate to="/report" replace />

  return (
    <>
      <PageHeader title="Предпросмотр отчёта" />
      <ReportPreview key={JSON.stringify(params)} params={params} />
    </>
  )
}

export default ReportPreviewPage

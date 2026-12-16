import { Navigate, useLocation } from 'react-router-dom'
import { Typography } from 'antd'
import ReportPreview from '@/features/report/ReportPreview'
import type { ReportParams } from '@/features/report/types'

function ReportPreviewPage() {
  const params = useLocation().state as ReportParams | null

  // Если зашли по прямой ссылке без параметров — возвращаем к форме
  if (!params) return <Navigate to="/report" replace />

  return (
    <>
      <Typography.Title level={2}>Предпросмотр отчёта</Typography.Title>
      <ReportPreview key={JSON.stringify(params)} params={params} />
    </>
  )
}

export default ReportPreviewPage

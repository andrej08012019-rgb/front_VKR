import { Typography } from 'antd'
import ReportForm from '@/features/report/ReportForm'

function ReportPage() {
  return (
    <>
      <Typography.Title level={2}>Формирование отчёта</Typography.Title>
      <ReportForm />
    </>
  )
}

export default ReportPage

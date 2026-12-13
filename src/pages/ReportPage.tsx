import PageHeader from '@/components/PageHeader'
import ReportForm from '@/features/report/ReportForm'

function ReportPage() {
  return (
    <>
      <PageHeader
        title="Формирование отчёта"
        description="Выберите тип отчёта и период, затем проверьте документ перед скачиванием."
      />
      <ReportForm />
    </>
  )
}

export default ReportPage

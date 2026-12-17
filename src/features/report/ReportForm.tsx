import { useNavigate } from 'react-router-dom'
import { Button, Card, Form, Select } from 'antd'
import dayjs from 'dayjs'
import { useDictionaries } from '@/features/dictionaries/DictionariesContext'
import type { ReportParams } from './types'
import { message } from 'antd'
import { createReport } from '@/api/reports'

const currentYear = dayjs().year()

const typeOptions = [
  { value: 'annual', label: 'Годовой отчёт' },
  { value: 'quarterly', label: 'Квартальный отчёт по палате' },
]

const yearOptions = Array.from({ length: 5 }, (_, i) => {
  const y = currentYear - i
  return { value: y, label: String(y) }
})

const quarterOptions = [
  { value: 1, label: 'I квартал (янв – март)' },
  { value: 2, label: 'II квартал (апр – июнь)' },
  { value: 3, label: 'III квартал (июль – сент)' },
  { value: 4, label: 'IV квартал (окт – дек)' },
]

function ReportForm() {
  const [form] = Form.useForm<ReportParams>()
  const type = Form.useWatch('type', form)
  const navigate = useNavigate()
  const { data: dicts, loading: dictsLoading } = useDictionaries()
  // Палата в отчёте передаётся названием: оно подставляется в шаблон
  const chamberOptions = (dicts?.chambers ?? []).map((c) => ({
  value: c.id,
  label: c.name,
}))

  const handleFinish = async (values: ReportParams) => {
  if (values.type === 'quarterly') {
    try {
      const report = await createReport({
        type: 1,
        chamber: values.chamber!,
        year: values.year,
        quarter: values.quarter! - 1,
      })

      navigate('/report/preview', {
  state: {
    ...values,
    chamberName: dicts?.chambers.find(
      (c) => c.id === values.chamber
    )?.name ?? '',
    report,
  },
})
    } catch (error) {
      console.error('Ошибка формирования отчёта:', error)
      message.error('Не удалось получить данные отчёта')
    }

    return
  }

  // Годовой отчёт пока не отправляем:
  // соответствующий тип и логика на бэкенде ещё не подтверждены.
  navigate('/report/preview', { state: values })
}

  return (
    <Card style={{ maxWidth: 520 }}>
      <Form<ReportParams>
        form={form}
        layout="vertical"
        initialValues={{ year: currentYear }}
        onFinish={handleFinish}
      >
        <Form.Item
          name="type"
          label="Тип отчёта"
          rules={[{ required: true, message: 'Выберите тип отчёта' }]}
        >
          <Select options={typeOptions} placeholder="Выберите тип отчёта" />
        </Form.Item>

        {type === 'quarterly' && (
          <Form.Item
            name="chamber"
            label="Общественная палата"
            preserve={false}
            rules={[{ required: true, message: 'Выберите палату' }]}
          >
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              loading={dictsLoading}
              options={chamberOptions}
              placeholder="Выберите палату"
            />
          </Form.Item>
        )}

        {type && (
          <Form.Item
            name="year"
            label="Год"
            rules={[{ required: true, message: 'Выберите год' }]}
          >
            <Select options={yearOptions} />
          </Form.Item>
        )}

        {type === 'quarterly' && (
          <Form.Item
            name="quarter"
            label="Квартал"
            preserve={false}
            rules={[{ required: true, message: 'Выберите квартал' }]}
          >
            <Select options={quarterOptions} placeholder="Выберите квартал" />
          </Form.Item>
        )}

        <Button type="primary" htmlType="submit">
          Сформировать отчёт
        </Button>
      </Form>
    </Card>
  )
}

export default ReportForm
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Empty, Result, Space, Spin, Typography, message } from 'antd'
import { ArrowLeftOutlined, DownloadOutlined } from '@ant-design/icons'
import { renderAsync } from 'docx-preview'
import { generateQuarterlyReport, reportFileName, saveBlob } from './generateReport'
import type { ReportParams } from './types'

function describe(p: ReportParams) {
  return p.type === 'annual'
    ? `Годовой отчёт, ${p.year} год`
    : `${p.chamberName}, ${p.quarter} квартал ${p.year} года`
}

type Status = 'loading' | 'ready' | 'error'

function ReportPreview({ params }: { params: ReportParams }) {
  const [messageApi, contextHolder] = message.useMessage()
  const [status, setStatus] = useState<Status>('loading')
  const [blob, setBlob] = useState<Blob | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const isAnnual = params.type === 'annual'

  // Генерируем документ и рисуем его в контейнере
  useEffect(() => {
    if (isAnnual) return
    let cancelled = false

    generateQuarterlyReport(params)
      .then(async (generated) => {
        if (cancelled || !containerRef.current) return
        containerRef.current.innerHTML = ''
        await renderAsync(generated, containerRef.current, undefined, {
          className: 'docx',
          inWrapper: true,
        })
        if (cancelled) return
        setBlob(generated)
        setStatus('ready')
      })
      .catch((e) => {
        if (cancelled) return
        console.error(e)
        setStatus('error')
        messageApi.error('Не удалось сформировать документ')
      })

    return () => {
      cancelled = true
    }
  }, [params, isAnnual, messageApi])

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      {contextHolder}
      <Space wrap>
        <Link to="/report">
          <Button icon={<ArrowLeftOutlined />}>Назад к параметрам</Button>
        </Link>
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          disabled={!blob}
          onClick={() => blob && saveBlob(blob, reportFileName(params))}
        >
          Скачать отчёт
        </Button>
      </Space>

      <Typography.Text type="secondary">{describe(params)}</Typography.Text>

      {isAnnual ? (
        <Empty description="Годовой отчёт будет собираться из квартальных отчётов всех палат. Пока не реализовано." />
      ) : (
        <>
          {status === 'loading' && <Spin size="large" style={{ display: 'block', margin: 48 }} />}
          {status === 'error' && <Result status="error" title="Не удалось построить предпросмотр" />}
          {/* Сюда docx-preview рисует страницы документа */}
          <div ref={containerRef} style={{ overflowX: 'auto' }} />
        </>
      )}
    </Space>
  )
}

export default ReportPreview
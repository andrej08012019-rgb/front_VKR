import type { ReactNode } from 'react'
import { Typography } from 'antd'

interface Props {
  title: string
  description?: string
  extra?: ReactNode
}

function PageHeader({ title, description, extra }: Props) {
  return (
    <div className="page-header">
      <div>
        <Typography.Title level={1}>{title}</Typography.Title>
        {description && <p>{description}</p>}
      </div>
      {extra}
    </div>
  )
}

export default PageHeader

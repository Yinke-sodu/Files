import { useState } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/empty-state/EmptyState'
import { breadcrumb } from '@/data/mockData'
import type { ViewMode } from '@/types'

export function FileManager() {
  const [viewMode, setViewMode] = useState<ViewMode>('list')

  return (
    <AppLayout
      breadcrumbItems={breadcrumb}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      statusCount={8}
    >
      <EmptyState
        onUploadFolder={() => console.log('upload folder')}
        onNewFolder={() => console.log('new folder')}
        onUploadFile={() => console.log('upload file')}
      />
    </AppLayout>
  )
}

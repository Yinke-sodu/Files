import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { StatusBar } from './StatusBar'
import type { ViewMode } from '@/types'

interface AppLayoutProps {
  breadcrumbItems: string[]
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  statusCount: number
  children: React.ReactNode
}

export function AppLayout({
  breadcrumbItems,
  viewMode,
  onViewModeChange,
  statusCount,
  children,
}: AppLayoutProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--color-bg-page)]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          breadcrumbItems={breadcrumbItems}
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
        />
        <div className="flex-1 flex items-center justify-center overflow-auto">{children}</div>
        <StatusBar count={statusCount} />
      </div>
    </div>
  )
}

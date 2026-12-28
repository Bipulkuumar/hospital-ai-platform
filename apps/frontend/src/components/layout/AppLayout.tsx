import { useState, type ReactNode } from 'react'
import { Sidebar, type SidebarNavItem } from './Sidebar'
import { Topbar, type BreadcrumbItem } from './Topbar'

export interface AppLayoutProps {
  portalLabel: string
  portalTag?: string
  accent?: 'admin' | 'operations'
  navItems: SidebarNavItem[]
  switchPortal: { label: string; to: string; description: string }
  title: string
  breadcrumb: BreadcrumbItem[]
  showSearch?: boolean
  children: ReactNode
}

export function AppLayout({
  portalLabel,
  portalTag,
  accent = 'admin',
  navItems,
  switchPortal,
  title,
  breadcrumb,
  showSearch = true,
  children,
}: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen flex bg-light-background">
      <Sidebar
        portalLabel={portalLabel}
        items={navItems}
        switchPortal={switchPortal}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        accent={accent}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          title={title}
          breadcrumb={breadcrumb}
          onOpenSidebar={() => setSidebarOpen(true)}
          portalTag={portalTag}
          showSearch={showSearch}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  )
}

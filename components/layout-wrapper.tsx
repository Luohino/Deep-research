'use client'

import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { usePathname } from 'next/navigation'

interface LayoutWrapperProps {
  children: React.ReactNode
  sidebar: React.ReactNode
  header: React.ReactNode
  user: any // Type this properly based on your user object if needed
}

export function LayoutWrapper({ children, sidebar, header, user }: LayoutWrapperProps) {
  const pathname = usePathname()
  const isAuthPage = pathname.startsWith('/auth')

  return (
    <SidebarProvider defaultOpen>
      {!isAuthPage && sidebar}
      <SidebarInset className="flex flex-col flex-1 min-w-0 h-[100dvh] bg-background text-foreground overflow-hidden">
        {!isAuthPage && header}
        <main className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

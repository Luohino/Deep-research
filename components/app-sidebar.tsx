'use client'

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { ChatHistoryClient } from './sidebar/chat-history-client'
import { IconLogo } from './ui/icons'
import { useUser } from './user-provider'

export default function AppSidebar() {
  const { user } = useUser()
  const hasUser = !!user
  const { setOpenMobile, isMobile } = useSidebar()
  return (
    <Sidebar side="left" variant="sidebar" collapsible="offcanvas">
      <SidebarHeader className="flex flex-row justify-between items-center">
        <Link href="/" className="flex items-center gap-2 px-2 py-3" onClick={() => { if (isMobile) setOpenMobile(false) }}>
          <IconLogo className={cn('size-5')} />
          <span className="font-semibold text-sm">LutervynDR</span>
        </Link>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent className="flex flex-col px-2 py-4 h-full">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link
                href="/"
                className="flex items-center gap-2"
                onClick={e => {
                  if (isMobile) setOpenMobile(false)
                  window.dispatchEvent(new CustomEvent('new-chat'))
                }}
              >
                <Plus className="size-4" />
                <span>New</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {hasUser && (
          <div className="flex-1 overflow-y-auto">
            <ChatHistoryClient />
          </div>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}

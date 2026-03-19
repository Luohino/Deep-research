'use client'

import { usePathname } from 'next/navigation'
import React, { useState } from 'react'

import { cn } from '@/lib/utils'

import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { useUser } from '@/components/user-provider'

import { FeedbackModal } from './feedback-modal'
import GuestMenu from './guest-menu'
import { Button } from './ui/button'
import UserMenu from './user-menu'

export const Header: React.FC = () => {
  const { user } = useUser()
  const { open } = useSidebar()
  const pathname = usePathname()
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const isRootPage = pathname === '/'

  return (
    <>
      <header
        className={cn(
          'w-full p-3 flex justify-between items-center z-10 backdrop-blur-sm lg:backdrop-blur-none bg-background/80 lg:bg-transparent transition-all duration-200 ease-in-out'
        )}
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          {!open && <SidebarTrigger className="-ml-1" />}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {isRootPage && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFeedbackOpen(true)}
            >
              Feedback
            </Button>
          )}
          {user ? <UserMenu user={user} /> : <GuestMenu />}
        </div>
      </header>

      {isRootPage && (
        <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      )}
    </>
  )
}

export default Header

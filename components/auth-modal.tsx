'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { IconLogo } from '@/components/ui/icons'

interface AuthModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-none shadow-2xl bg-background/80 backdrop-blur-2xl">
        <DialogHeader className="items-center text-center">
          <div className="mx-auto mb-8 flex size-24 items-center justify-center rounded-full bg-secondary/50 shadow-inner">
            <IconLogo className="size-16" />
          </div>
          <DialogTitle className="text-3xl font-bold tracking-tight">
            Research Protocol
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground mt-2">
            Access the Lutervyn Deep Research nexus. 
            Authenticate to sync your laboratory insights.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-8 space-y-4">
          <Button asChild className="w-full rounded-full py-6 text-lg font-semibold shadow-lg hover:scale-[1.02] transition-transform" size="lg">
            <Link href="/auth/sign-up?mode=signup">Initialize Account</Link>
          </Button>
          <Button asChild variant="outline" className="w-full rounded-full py-6 text-lg font-semibold border-secondary hover:bg-secondary/50 transition-all" size="lg">
            <Link href="/auth/login?mode=login">Resume Session</Link>
          </Button>
        </div>
        <div className="mt-6 text-center text-xs text-muted-foreground italic">
          Secure biometric-grade encryption active.
        </div>
      </DialogContent>
    </Dialog>
  )
}

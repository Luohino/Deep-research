'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/index'

import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from '@/components/ui/card'
import { IconLogo } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Lock } from 'lucide-react'

export function UpdatePasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== repeatPassword) {
      setError('Passwords do not match')
      return
    }
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      toast.success('Password updated successfully!')
      router.push('/')
      router.refresh()
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6 items-center justify-center w-full max-w-md mx-auto', className)} {...props}>
      <Card className="w-full border-none shadow-2xl bg-background/50 backdrop-blur-xl">
        <CardHeader className="text-center pb-8">
          <div className="flex justify-center mb-6">
            <IconLogo className="size-16" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">Secure Account</CardTitle>
          <CardDescription className="text-base mt-2">
            Establish your new secure access credentials.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New Password</Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter new password"
                    required
                    className="pl-12 py-6 rounded-full bg-secondary/50 border-none focus-visible:ring-2 focus-visible:ring-primary"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="repeat-password">Confirm Password</Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
                  <Input
                    id="repeat-password"
                    type="password"
                    placeholder="Repeat new password"
                    required
                    className="pl-12 py-6 rounded-full bg-secondary/50 border-none focus-visible:ring-2 focus-visible:ring-primary"
                    value={repeatPassword}
                    onChange={e => setRepeatPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>
            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm text-center font-medium">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full rounded-full py-6 text-lg font-semibold shadow-lg hover:scale-[1.02] transition-transform" disabled={isLoading}>
              {isLoading ? 'Updating Vault...' : 'Save New Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Link href="/" className="text-xs text-muted-foreground flex items-center gap-2 hover:text-foreground transition-colors group">
        <ArrowLeft className="size-3 group-hover:-translate-x-1 transition-transform" /> Back to Home
      </Link>
    </div>
  )
}

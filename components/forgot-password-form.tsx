'use client'

import Link from 'next/link'
import { useState } from 'react'

import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/index'

import { IconLogo } from '@/components/ui/icons'
import { ArrowLeft, Mail } from 'lucide-react'

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      // The url which will be included in the email. This URL needs to be configured in your redirect URLs in the Supabase dashboard at https://supabase.com/dashboard/project/_/auth/url-configuration
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.host === 'localhost:3000' ? 'http://' : 'https://'}${window.location.host}/auth/update-password`
      })
      if (error) throw error
      setSuccess(true)
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6 items-center justify-center w-full px-4', className)} {...props}>
      <div className="w-full bg-[#fff] p-8 rounded-[2.5rem] shadow-xl border-none">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <IconLogo className="size-12" />
          </div>
          <h2 className="text-2xl font-bold text-[#333] mb-2">
            {success ? 'Email Sent' : 'Reset Password'}
          </h2>
          <p className="text-[#888] text-sm leading-relaxed max-w-70 mx-auto">
            {success
              ? 'Check your inbox for the password reset link.'
              : 'Enter your email address to receive a reset link.'}
          </p>
        </div>

        {success ? (
          <div className="space-y-4 text-center">
            <button className="w-full h-12.5 rounded-[50px] bg-black text-white font-semibold text-sm hover:bg-[#333] transition-all duration-300">
              <Link href="/auth/login" className="flex items-center justify-center w-full h-full">Back to Login</Link>
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="h-12.5 bg-[#f0f0f0] rounded-[50px] flex items-center px-5 focus-within:ring-2 focus-within:ring-black/10 transition-all duration-300">
              <Mail className="size-4 shrink-0 text-[#acacac]" />
              <input
                id="email"
                type="email"
                placeholder="Email address"
                required
                className="ml-3 bg-transparent border-none outline-none w-full text-sm font-medium text-[#333] placeholder:text-[#aaa]"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-destructive text-xs text-center font-medium bg-destructive/5 py-2 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12.5 rounded-[50px] bg-black text-white font-semibold text-sm hover:bg-[#333] transition-all duration-300 disabled:opacity-50 disabled:cursor-wait"
              disabled={isLoading}
            >
              {isLoading ? 'Sending...' : 'Send Reset Link'}
            </button>

            <div className="text-center pt-4 border-t border-[#f0f0f0]">
              <Link
                href="/auth/login"
                className="text-sm text-[#aaa] hover:text-[#333] transition-colors flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="size-3.5" />
                Back to login
              </Link>
            </div>
          </form>
        )}
      </div>

      <Link href="/" className="mt-2 text-xs text-[#acacac] flex items-center gap-2 hover:text-white transition-colors group">
        <ArrowLeft className="size-3.5 group-hover:-translate-x-1 transition-transform" /> Back to Home
      </Link>
    </div>
  )
}

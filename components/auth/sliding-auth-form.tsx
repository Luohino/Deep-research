'use client'

import { IconGoogle } from '@/components/ui/icons'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import styles from './sliding-auth-form.module.css'

export function SlidingAuthForm() {
  const searchParams = useSearchParams()
  const initialMode = searchParams.get('mode') === 'signup'
  const [isSignUpMode, setIsSignUpMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const mode = searchParams.get('mode')
    if (mode === 'signup') setIsSignUpMode(true)
    else if (mode === 'login') setIsSignUpMode(false)
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      if (error) throw error
      toast.success('Welcome back to LutervynDR!')
      router.push('/')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`
        }
      })
      if (error) throw error
      toast.success('Check your email to verify your account!')
      router.push('/auth/sign-up-success')
    } catch (error: any) {
      toast.error(error.message || 'Signup failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialLogin = async () => {
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${location.origin}/auth/oauth`
        }
      })
      if (error) throw error
    } catch (error: any) {
      toast.error(error.message || 'Google login failed')
      setIsLoading(false)
    }
  }

  return (
    <div className={cn(styles.container, isSignUpMode && styles.signUpMode)}>
      <div className={styles.formsContainer}>
        <div className={styles.signinSignup}>
          {/* Sign In Form */}
          <form className={cn(styles.form, styles.signInForm)} onSubmit={handleLogin}>
            <h2 className={styles.title}>Sign in</h2>
            
            <div className={styles.inputField}>
              <Mail className="size-5 shrink-0" style={{ color: '#acacac' }} />
              <input 
                type="email" 
                placeholder="Email Address" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="ml-4"
              />
            </div>
            
            <div className={styles.inputField}>
              <Lock className="size-5 shrink-0" style={{ color: '#acacac' }} />
              <input 
                type={showPassword ? 'text' : 'password'} 
                placeholder="Password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="ml-4"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.visibilityToggle}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>

            <div className="w-full max-w-[380px] flex justify-end mb-4 px-4">
              <Link href="/auth/forgot-password" className="text-sm font-bold text-[#acacac] hover:text-[#000] uppercase tracking-wider transition-colors">
                Forgot password?
              </Link>
            </div>

            <button type="submit" className={styles.btn} disabled={isLoading}>
              {isLoading ? 'Processing...' : 'Login'}
            </button>
            
            <p className={styles.socialText}>Or sign in with Google</p>
            <div className={styles.socialMedia}>
              <button type="button" onClick={handleSocialLogin} className={styles.socialIcon} title="Sign in with Google">
                <IconGoogle className="size-6" />
              </button>
            </div>

            <Link href="/" className="mt-8 text-[11px] font-bold text-[#acacac] flex items-center gap-2 hover:text-[#000] uppercase tracking-widest transition-colors group">
              <ArrowLeft className="size-3 group-hover:-translate-x-1 transition-transform" /> Back to Nexus
            </Link>
          </form>

          {/* Sign Up Form */}
          <form className={cn(styles.form, styles.signUpForm)} onSubmit={handleSignUp}>
            <h2 className={styles.title}>Sign up</h2>
            
            <div className={styles.inputField}>
              <Mail className="size-5 shrink-0" style={{ color: '#acacac' }} />
              <input 
                type="email" 
                placeholder="Email Address" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="ml-4"
              />
            </div>
            
            <div className={styles.inputField}>
              <Lock className="size-5 shrink-0" style={{ color: '#acacac' }} />
              <input 
                type={showPassword ? 'text' : 'password'} 
                placeholder="Create Password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="ml-4"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.visibilityToggle}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>

            <div className={styles.inputField}>
              <Lock className="size-5 shrink-0" style={{ color: '#acacac' }} />
              <input 
                type={showPassword ? 'text' : 'password'} 
                placeholder="Repeat Password" 
                required 
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                autoComplete="new-password"
                className="ml-4"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.visibilityToggle}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>

            <button type="submit" className={styles.btn} disabled={isLoading}>
              {isLoading ? 'Processing...' : 'Sign Up'}
            </button>
            
            <p className={styles.socialText}>Or sign up with Google</p>
            <div className={styles.socialMedia}>
              <button type="button" onClick={handleSocialLogin} className={styles.socialIcon} title="Sign up with Google">
                <IconGoogle className="size-6" />
              </button>
            </div>

            <Link href="/" className="mt-8 text-[11px] font-bold text-[#acacac] flex items-center gap-2 hover:text-[#000] uppercase tracking-widest transition-colors group">
              <ArrowLeft className="size-3 group-hover:-translate-x-1 transition-transform" /> Back to Nexus
            </Link>
          </form>
        </div>
      </div>

      <div className={styles.panelsContainer}>
        <div className={cn(styles.panel, styles.leftPanel)}>
          <div className={styles.content}>
            <h3>New to LutervynDR?</h3>
            <p>
              Join the future of intelligence. Create an account to start your deep research journey today.
            </p>
            <button 
              className={styles.btnTransparent} 
              onClick={() => setIsSignUpMode(true)}
            >
              Sign up
            </button>
          </div>
          <img src="/auth/log.svg" className={styles.image} alt="Deep Research" />
        </div>
        <div className={cn(styles.panel, styles.rightPanel)}>
          <div className={styles.content}>
            <h3>Already a Researcher?</h3>
            <p>
              Welcome back to the workshop. Sign in to continue your discovery and manage your insights.
            </p>
            <button 
              className={styles.btnTransparent} 
              onClick={() => setIsSignUpMode(false)}
            >
              Sign in
            </button>
          </div>
          <img src="/auth/register.svg" className={styles.image} alt="Lutervyn Workshop" />
        </div>
      </div>
    </div>
  )
}

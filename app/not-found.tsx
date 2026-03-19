import { Button } from '@/components/ui/button'
import { IconLogo } from '@/components/ui/icons'
import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground px-6 py-24 sm:py-32 lg:px-8">
      <div className="text-center flex flex-col items-center gap-8">
        <IconLogo className="size-20 mb-4 opacity-80" />
        
        <div className="space-y-4">
          <p className="text-base font-semibold text-muted-foreground uppercase tracking-widest">
            Error 404
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-6xl uppercase">
            Lost in Research
          </h1>
          <p className="mt-6 text-base leading-7 text-muted-foreground max-w-md mx-auto">
            The data collection you are looking for has been moved, deleted, or never existed in this timeline. Let&apos;s get you back on track.
          </p>
        </div>

        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Button asChild variant="default" size="lg" className="rounded-full px-8 py-6 text-lg font-medium tracking-wide hover:scale-105 transition-transform">
            <Link href="/">Back to Core</Link>
          </Button>
          <Link href="/auth/login" className="text-sm font-semibold text-foreground hover:underline underline-offset-4">
            Sign In &rarr;
          </Link>
        </div>
      </div>
      
      {/* Subtle background decoration */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_50%,rgba(255,255,255,0.03)_0%,transparent_100%)] pointer-events-none" />
    </div>
  )
}

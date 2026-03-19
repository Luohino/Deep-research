'use client'

import { cn } from '@/lib/utils'

interface AnimatedLogoProps extends React.ComponentProps<'svg'> {
  status?: string
}

export function AnimatedLogo({
  className,
  status,
  ...props
}: AnimatedLogoProps) {
  return (
    <svg
      fill="currentColor"
      viewBox="0 0 256 256"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-8', className)}
      {...props}
    >
      <circle cx="128" cy="128" r="128" fill="black" />
      <g className="animate-look-around origin-center">
        <g className="animate-blink origin-center">
          <circle cx="102" cy="128" r="18" fill="white" />
          <circle cx="154" cy="128" r="18" fill="white" />
        </g>
      </g>
    </svg>
  )
}

 import { Redis } from '@upstash/redis'
import { NextRequest } from 'next/server'

const GLOBAL_RATE_LIMIT = 60 // 60 requests per minute
const AUTH_RATE_LIMIT = 5 // 5 registrations/logins per minute

export async function checkAndEnforceIpRateLimit(
  req: NextRequest
): Promise<Response | null> {
  // Only enforce in cloud deployment or if Redis is configured
  if (
    process.env.MORPHIC_CLOUD_DEPLOYMENT !== 'true' &&
    (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN)
  ) {
    return null
  }

  try {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!
    })

    const forwardedFor = req.headers.get('x-forwarded-for')
    const ip = forwardedFor ? forwardedFor.split(',')[0] : '127.0.0.1'
    const pathname = req.nextUrl.pathname

    // 1. Global Rate Limit
    const globalKey = `rl:global:${ip}`
    const globalCount = await redis.incr(globalKey)
    if (globalCount === 1) await redis.expire(globalKey, 60)

    if (globalCount > GLOBAL_RATE_LIMIT) {
      return new Response('Too many requests. Please slow down.', {
        status: 429,
        headers: { 'Retry-After': '60' }
      })
    }

    // 2. Auth-Specific Rate Limit (Anti-Spam)
    if (pathname.startsWith('/auth/sign-up') || pathname.startsWith('/auth/login')) {
      const authKey = `rl:auth:${ip}`
      const authCount = await redis.incr(authKey)
      if (authCount === 1) await redis.expire(authKey, 60)

      if (authCount > AUTH_RATE_LIMIT) {
        return new Response('Too many authentication attempts. Please try again in a minute.', {
          status: 429,
          headers: { 'Retry-After': '60' }
        })
      }
    }

    return null
  } catch (error) {
    console.error('IP Rate limit check failed:', error)
    return null // Fail open to not block users if Redis is down
  }
}

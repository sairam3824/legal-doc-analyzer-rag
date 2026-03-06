import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

interface RateLimitBucket {
  count: number
  resetAt: number
}

interface RateLimitOptions {
  key: string
  limit: number
  windowMs: number
}

const rateLimitStoreKey = '__legal_doc_analyzer_rate_limit_store__'
const cleanupCounterKey = '__legal_doc_analyzer_rate_limit_cleanup_counter__'

type GlobalStore = typeof globalThis & {
  [rateLimitStoreKey]?: Map<string, RateLimitBucket>
  [cleanupCounterKey]?: number
}

const globalStore = globalThis as GlobalStore
const rateLimitStore = globalStore[rateLimitStoreKey] || new Map<string, RateLimitBucket>()
globalStore[rateLimitStoreKey] = rateLimitStore
globalStore[cleanupCounterKey] = globalStore[cleanupCounterKey] || 0

function constantTimeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a)
  const bBuffer = Buffer.from(b)
  if (aBuffer.length !== bBuffer.length) return false
  return timingSafeEqual(aBuffer, bBuffer)
}

export function jsonError(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers })
}

export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp
  return request.ip || 'unknown'
}

export function requireApiAuth(request: NextRequest): NextResponse | null {
  const configuredToken = process.env.API_ACCESS_TOKEN?.trim()
  if (!configuredToken) return null

  // Allow same-origin browser requests so the built-in UI continues to work
  // without exposing the token to client-side code.
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite === 'same-origin') {
    return null
  }

  const requestOrigin = request.nextUrl.origin
  const originHeader = request.headers.get('origin')
  if (originHeader === requestOrigin) {
    return null
  }

  const refererHeader = request.headers.get('referer')
  if (refererHeader?.startsWith(requestOrigin)) {
    return null
  }

  const authHeader = request.headers.get('authorization') || ''
  const [scheme, token] = authHeader.split(' ')
  const isBearer = scheme?.toLowerCase() === 'bearer'

  if (!isBearer || !token || !constantTimeEqual(token, configuredToken)) {
    return jsonError('Unauthorized', 401, { 'WWW-Authenticate': 'Bearer' })
  }

  return null
}

function cleanupRateLimitStore(now: number) {
  globalStore[cleanupCounterKey] = (globalStore[cleanupCounterKey] || 0) + 1
  if ((globalStore[cleanupCounterKey] || 0) % 200 !== 0) {
    return
  }
  for (const [key, bucket] of rateLimitStore.entries()) {
    if (bucket.resetAt <= now) {
      rateLimitStore.delete(key)
    }
  }
}

export function enforceRateLimit(
  request: NextRequest,
  options: RateLimitOptions
): NextResponse | null {
  if (process.env.RATE_LIMIT_DISABLED === 'true') return null

  const now = Date.now()
  cleanupRateLimitStore(now)

  const ip = getClientIp(request)
  const key = `${options.key}:${ip}`
  const existing = rateLimitStore.get(key)

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + options.windowMs })
    return null
  }

  if (existing.count >= options.limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
    return jsonError('Too many requests. Please try again later.', 429, {
      'Retry-After': String(retryAfterSeconds),
    })
  }

  existing.count += 1
  rateLimitStore.set(key, existing)
  return null
}

export function logApiError(route: string, error: unknown) {
  if (error instanceof Error) {
    console.error(`${route} error:`, error.message)
    return
  }
  console.error(`${route} error:`, error)
}

export function isInvalidJsonError(error: unknown): boolean {
  return error instanceof SyntaxError
}

'use client'

import { useEffect, useRef } from 'react'
import { getSSEServiceInstance } from '../sse-api'
import type { SSEMessage } from '../types'

/** How often to look for a new SSE service (created on each connect). */
const INSTANCE_CHECK_MS = 5000

/**
 * Calls `handler` for each SSE event of `type`. Unlike subscribing once, it
 * follows the service instance: `connectSSE` replaces it on every (re)connect
 * (e.g. after a new login), which drops earlier subscriptions.
 */
export function useSSESubscription(
  type: string,
  handler: (message: SSEMessage) => void,
  enabled = true
): void {
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!enabled) return
    let service: ReturnType<typeof getSSEServiceInstance> = null
    let unsubscribe: (() => void) | null = null

    const attach = () => {
      const current = getSSEServiceInstance()
      if (current === service) return
      unsubscribe?.()
      unsubscribe = null
      service = current
      if (service) {
        unsubscribe = service.subscribe(type, (message) =>
          handlerRef.current(message)
        )
      }
    }

    attach()
    const interval = setInterval(attach, INSTANCE_CHECK_MS)
    return () => {
      clearInterval(interval)
      unsubscribe?.()
    }
  }, [type, enabled])
}

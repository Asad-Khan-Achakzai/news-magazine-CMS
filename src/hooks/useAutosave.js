'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Debounced autosave.
 * - `queueSave(payload)` schedules a save `delay` ms after the LAST change.
 * - Concurrent saves are serialized; the newest payload always wins.
 * - Status: idle | dirty | saving | saved | conflict | error
 */
export function useAutosave(saveFn, { delay = 3000 } = {}) {
  const [status, setStatus] = useState('idle')
  const timerRef = useRef(null)
  const pendingRef = useRef(null)
  const inFlightRef = useRef(false)
  const saveFnRef = useRef(saveFn)

  useEffect(() => {
    saveFnRef.current = saveFn
  }, [saveFn])

  const flush = useCallback(async () => {
    if (inFlightRef.current) return
    if (pendingRef.current === null) return

    const payload = pendingRef.current

    pendingRef.current = null
    inFlightRef.current = true
    setStatus('saving')

    try {
      await saveFnRef.current(payload)

      // A newer edit may have arrived while saving.
      if (pendingRef.current !== null) {
        inFlightRef.current = false
        await flush()

        return
      }

      setStatus('saved')
    } catch (err) {
      if (err?.response?.status === 409) {
        setStatus('conflict')
        pendingRef.current = null
      } else {
        setStatus('error')
      }
    } finally {
      inFlightRef.current = false
    }
  }, [])

  const queueSave = useCallback(
    payload => {
      pendingRef.current = payload
      setStatus('dirty')

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(flush, delay)
    },
    [delay, flush]
  )

  const saveNow = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    return flush()
  }, [flush])

  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), [])

  return { status, queueSave, saveNow, setStatus }
}

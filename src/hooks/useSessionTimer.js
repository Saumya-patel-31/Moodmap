/**
 * useSessionTimer.js
 *
 * Manages the Pomodoro-style session timer.
 *
 * Returns:
 *   elapsedSeconds     : total seconds since session started
 *   breakInSeconds     : seconds until next scheduled break
 *   isBreakDue         : boolean — true when it's break time
 *   sessionStartTime   : Date timestamp of session start
 *   startTimer()
 *   pauseTimer()
 *   resetTimer()
 *   dismissBreak()     : snoozes the break alert for 10 minutes
 */

import { useState, useEffect, useRef, useCallback } from 'react'

export function useSessionTimer(breakIntervalMinutes = 25) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isRunning, setIsRunning]           = useState(false)
  const [isBreakDue, setIsBreakDue]         = useState(false)
  const [sessionStartTime]                  = useState(() => Date.now())

  const intervalRef      = useRef(null)
  const snoozedUntilRef  = useRef(null)

  const breakIntervalSecs = breakIntervalMinutes * 60

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1

          // Check if a break is due (and not snoozed)
          const isOnBreakBoundary = next > 0 && next % breakIntervalSecs === 0
          const snoozed = snoozedUntilRef.current && Date.now() < snoozedUntilRef.current

          if (isOnBreakBoundary && !snoozed) {
            setIsBreakDue(true)
          }

          return next
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }

    return () => clearInterval(intervalRef.current)
  }, [isRunning, breakIntervalSecs])

  const startTimer = useCallback(() => setIsRunning(true),  [])
  const pauseTimer = useCallback(() => setIsRunning(false), [])
  const resetTimer = useCallback(() => {
    setIsRunning(false)
    setElapsedSeconds(0)
    setIsBreakDue(false)
  }, [])

  const dismissBreak = useCallback(() => {
    setIsBreakDue(false)
    // Snooze for 10 minutes
    snoozedUntilRef.current = Date.now() + 10 * 60 * 1000
  }, [])

  const breakInSeconds = breakIntervalSecs - (elapsedSeconds % breakIntervalSecs)

  return {
    elapsedSeconds,
    breakInSeconds,
    isBreakDue,
    isRunning,
    sessionStartTime,
    startTimer,
    pauseTimer,
    resetTimer,
    dismissBreak,
  }
}

// ── Helper exported for display ───────────────────────────────────────────────

export function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60

  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`
  return `${s}s`
}

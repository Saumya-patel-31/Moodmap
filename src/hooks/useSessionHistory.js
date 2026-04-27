/**
 * useSessionHistory.js
 *
 * Reads and writes session summaries to localStorage.
 * Each session summary is stored as a JSON object.
 *
 * Returns:
 *   sessions          : SessionSummary[]
 *   saveSession(data) : persist a completed session
 *   clearSessions()   : wipe all stored sessions
 *   getInsights()     : derived stats (best focus time, peak subjects, etc.)
 */

import { useState, useCallback } from 'react'
import { saveSession as storageSave, getSessions, clearSessions as storageClear } from '../utils/storage.js'

export function useSessionHistory() {
  const [sessions, setSessions] = useState(() => {
    try { return getSessions() } catch { return [] }
  })

  const saveSession = useCallback((data) => {
    const summary = {
      id:            Date.now(),
      date:          new Date().toISOString(),
      durationMins:  Math.round(data.elapsedSeconds / 60),
      avgFocusScore: data.avgFocusScore,
      peakState:     data.peakState,
      tasksCompleted: data.tasksCompleted,
      subjects:      data.subjects || [],
      moodHistory:   data.moodHistory || [],
    }
    storageSave(summary)
    setSessions(getSessions())
  }, [])

  const clearSessions = useCallback(() => {
    storageClear()
    setSessions([])
  }, [])

  const getInsights = useCallback(() => {
    if (sessions.length === 0) return null

    // Best focus hour (0–23)
    const hourBuckets = Array(24).fill(0).map(() => ({ total: 0, count: 0 }))
    sessions.forEach((s) => {
      const hour = new Date(s.date).getHours()
      hourBuckets[hour].total += s.avgFocusScore
      hourBuckets[hour].count += 1
    })
    const bestHour = hourBuckets.reduce((best, b, i) => {
      if (b.count === 0) return best
      const avg = b.total / b.count
      return avg > (best.avg || 0) ? { hour: i, avg } : best
    }, {})

    // Most studied subject
    const subjectCount = {}
    sessions.forEach((s) => {
      s.subjects.forEach((sub) => {
        subjectCount[sub] = (subjectCount[sub] || 0) + 1
      })
    })
    const topSubject = Object.entries(subjectCount).sort((a, b) => b[1] - a[1])[0]?.[0]

    // Average session focus
    const avgFocus = Math.round(
      sessions.reduce((sum, s) => sum + s.avgFocusScore, 0) / sessions.length
    )

    // Total study hours
    const totalHours = (sessions.reduce((sum, s) => sum + s.durationMins, 0) / 60).toFixed(1)

    return {
      bestHour: bestHour.hour,
      topSubject,
      avgFocus,
      totalHours,
      sessionCount: sessions.length,
    }
  }, [sessions])

  return { sessions, saveSession, clearSessions, getInsights }
}

/**
 * useMoodScore.js
 *
 * React hook that owns the MoodEngine lifecycle.
 * Starts the engine when mounted, stops it when unmounted.
 *
 * Returns:
 *   moodState  : latest MoodState object ({ score, state, signals, timestamp })
 *   history    : array of past MoodState objects (last 90 min)
 *   engineRef  : ref to the MoodEngine instance (for accessing videoElement etc.)
 *   isReady    : boolean — true once the engine has emitted its first reading
 *   error      : string | null — set if camera permission was denied
 */

import { useState, useEffect, useRef } from 'react'
import { MoodEngine } from '../engine/moodEngine.js'

const DEFAULT_MOOD_STATE = {
  score: 0,
  state: 'zone',
  signals: { blinkFatigue: 0, gazeScore: 0, postureScore: 0, typingScore: 0, envScore: 0 },
  timestamp: null,
  faceDetected: false,
}

export function useMoodScore() {
  const [moodState, setMoodState]   = useState(DEFAULT_MOOD_STATE)
  const [history, setHistory]       = useState([])
  const [isReady, setIsReady]       = useState(false)
  const [error, setError]           = useState(null)
  const engineRef = useRef(null)

  useEffect(() => {
    let engine = new MoodEngine()
    engineRef.current = engine
    let cancelled = false

    async function boot() {
      try {
        await engine.init()
        if (cancelled) return

        engine.start((state) => {
          if (cancelled) return
          setMoodState(state)
          setHistory(engine.getHistory())
          if (!isReady) setIsReady(true)
        })

        setIsReady(false) // will be set true on first emission
      } catch (err) {
        if (!cancelled) {
          setError(
            err.name === 'NotAllowedError'
              ? 'Camera permission denied. Please allow camera access and refresh.'
              : `Could not start mood tracking: ${err.message}`
          )
        }
      }
    }

    boot()

    return () => {
      cancelled = true
      engine.stop()
      engineRef.current = null
    }
  }, [])

  return { moodState, history, engineRef, isReady, error }
}

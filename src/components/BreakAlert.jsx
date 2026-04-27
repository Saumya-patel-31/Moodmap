/**
 * BreakAlert.jsx
 *
 * Shown when a Pomodoro break is due or burnout is detected.
 * Contains a simple 5-minute countdown and breathing prompt.
 *
 * Props:
 *   forced    : boolean — true if triggered by burnout (can't easily dismiss)
 *   onDismiss : () => void
 */

import { useState, useEffect } from 'react'

const BREAK_SECONDS = 5 * 60  // 5-minute break

export default function BreakAlert({ forced, onDismiss }) {
  const [remaining, setRemaining] = useState(BREAK_SECONDS)
  const [phase, setPhase]         = useState('inhale') // inhale | exhale

  // Countdown timer
  useEffect(() => {
    if (remaining <= 0) {
      onDismiss()
      return
    }
    const id = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => clearInterval(id)
  }, [remaining])

  // Breathing phase animation (4s in, 4s out)
  useEffect(() => {
    const id = setInterval(() => {
      setPhase((p) => p === 'inhale' ? 'exhale' : 'inhale')
    }, 4000)
    return () => clearInterval(id)
  }, [])

  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const timeStr = `${mins}:${String(secs).padStart(2, '0')}`

  const circleScale = phase === 'inhale' ? 1.15 : 0.85

  return (
    <div style={{
      background: forced ? 'var(--red-bg)' : 'var(--amber-bg)',
      border: `0.5px solid ${forced ? 'var(--red)' : 'var(--amber)'}`,
      borderRadius: 'var(--radius-lg)',
      padding: '20px 24px',
      marginBottom: 16,
      display: 'flex',
      alignItems: 'center',
      gap: 24,
    }}>

      {/* Breathing circle */}
      <div style={{ flexShrink: 0, width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          width: 44, height: 44,
          borderRadius: '50%',
          background: forced ? 'var(--red)' : 'var(--amber)',
          opacity: 0.35,
          transform: `scale(${circleScale})`,
          transition: 'transform 4s ease-in-out',
        }} />
      </div>

      {/* Message */}
      <div style={{ flex: 1 }}>
        <div style={{
          fontWeight: 500, fontSize: 14,
          color: forced ? 'var(--red)' : 'var(--amber)',
          marginBottom: 3,
        }}>
          {forced
            ? 'Burnout detected — mandatory break time'
            : 'Time for a break'}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
          {phase === 'inhale' ? 'Breathe in slowly…' : 'Breathe out slowly…'}
          {' '}Step away from your screen.
        </div>
      </div>

      {/* Timer + dismiss */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <span style={{
          fontVariantNumeric: 'tabular-nums',
          fontSize: 20, fontWeight: 500,
          color: forced ? 'var(--red)' : 'var(--amber)',
        }}>
          {timeStr}
        </span>
        {!forced && (
          <button onClick={onDismiss} style={{ fontSize: 11, padding: '3px 10px' }}>
            Skip break
          </button>
        )}
      </div>
    </div>
  )
}

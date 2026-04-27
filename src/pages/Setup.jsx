/**
 * Setup.jsx
 *
 * First screen the user sees.
 * Collects: name, study subject preset, break interval, and requests
 * camera permissions before the session starts.
 */

import { useState } from 'react'
import { TASK_PRESETS } from '../data/defaultTasks.js'
import { getSessionCount } from '../utils/storage.js'

export default function Setup({ onStart, onReview }) {
  const [name, setName]         = useState('')
  const [preset, setPreset]     = useState('biochem')
  const [breakMins, setBreakMins] = useState(25)
  const [customTasks, setCustomTasks] = useState('')
  const [useCustom, setUseCustom]     = useState(false)
  const [cameraStatus, setCameraStatus] = useState('idle') // idle | checking | granted | denied
  const [error, setError] = useState(null)

  const sessionCount = getSessionCount()

  async function requestCamera() {
    setCameraStatus('checking')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      stream.getTracks().forEach((t) => t.stop()) // release immediately — engine will re-acquire
      setCameraStatus('granted')
    } catch {
      setCameraStatus('denied')
      setError('Camera access is required for mood tracking. Please allow it in your browser settings.')
    }
  }

  function buildTasks() {
    if (useCustom && customTasks.trim()) {
      return customTasks
        .split('\n')
        .filter((l) => l.trim())
        .map((line, i) => {
          const parts = line.split(',')
          return {
            title:           parts[0]?.trim() || `Task ${i + 1}`,
            durationMinutes: parseInt(parts[1]) || 25,
            difficulty:      parts[2]?.trim() || 'medium',
            subject:         parts[3]?.trim() || 'Custom',
          }
        })
    }
    return TASK_PRESETS[preset] || TASK_PRESETS.general
  }

  function handleStart() {
    if (cameraStatus !== 'granted') {
      setError('Please grant camera access before starting.')
      return
    }
    setError(null)
    onStart({
      name:       name || 'Student',
      tasks:      buildTasks(),
      breakMins,
      startedAt:  Date.now(),
    })
  }

  return (
    <div style={{ maxWidth: 520, margin: '0 auto', padding: '48px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: 28, fontWeight: 500, marginBottom: 6 }}>MoodMap</h1>
        <p style={{ color: 'var(--text-2)', fontSize: 14 }}>
          Emotion-aware study planner · everything runs in your browser
        </p>
        {sessionCount > 0 && (
          <button
            onClick={onReview}
            style={{ marginTop: 10, fontSize: 12, padding: '4px 12px' }}
          >
            View past sessions ({sessionCount}) →
          </button>
        )}
      </div>

      {/* Name */}
      <div style={{ marginBottom: 20 }}>
        <div className="label">Your name (optional)</div>
        <input
          type="text"
          placeholder="e.g. Alex"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {/* Preset selector */}
      <div style={{ marginBottom: 20 }}>
        <div className="label">Study subject preset</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {Object.keys(TASK_PRESETS).map((key) => (
            <button
              key={key}
              onClick={() => { setPreset(key); setUseCustom(false) }}
              style={{
                padding: '6px 14px',
                borderColor: preset === key && !useCustom ? 'var(--purple)' : undefined,
                background:  preset === key && !useCustom ? 'var(--purple-bg)' : undefined,
                color:       preset === key && !useCustom ? 'var(--purple)' : undefined,
                textTransform: 'capitalize',
              }}
            >
              {key}
            </button>
          ))}
          <button
            onClick={() => setUseCustom(true)}
            style={{
              padding: '6px 14px',
              borderColor: useCustom ? 'var(--purple)' : undefined,
              background:  useCustom ? 'var(--purple-bg)' : undefined,
              color:       useCustom ? 'var(--purple)' : undefined,
            }}
          >
            Custom
          </button>
        </div>

        {!useCustom && (
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
            {TASK_PRESETS[preset]?.length} tasks pre-loaded ·{' '}
            {TASK_PRESETS[preset]?.reduce((s, t) => s + t.durationMinutes, 0)} min total
          </div>
        )}

        {useCustom && (
          <textarea
            rows={5}
            placeholder={'One task per line:\nTask title, duration (mins), difficulty (easy/medium/hard), subject\n\nExample:\nFlashcard review, 15, easy, Biology\nPractice problems, 30, hard, Biology'}
            value={customTasks}
            onChange={(e) => setCustomTasks(e.target.value)}
            style={{ marginTop: 8, fontFamily: 'var(--font-mono, monospace)', fontSize: 12 }}
          />
        )}
      </div>

      {/* Break interval */}
      <div style={{ marginBottom: 28 }}>
        <div className="label" style={{ marginBottom: 8 }}>
          Break interval — {breakMins} minutes
        </div>
        <input
          type="range"
          min={10} max={60} step={5}
          value={breakMins}
          onChange={(e) => setBreakMins(Number(e.target.value))}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
          <span>10 min</span>
          <span>25 min (Pomodoro)</span>
          <span>60 min</span>
        </div>
      </div>

      {/* Camera permission */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 3 }}>Camera access</div>
            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>
              {cameraStatus === 'idle'    && 'Required for face-based mood detection.'}
              {cameraStatus === 'checking' && 'Checking…'}
              {cameraStatus === 'granted' && '✓ Camera access granted — video stays in your browser.'}
              {cameraStatus === 'denied'  && '✗ Access denied — check browser settings.'}
            </div>
          </div>
          {cameraStatus !== 'granted' && (
            <button
              onClick={requestCamera}
              disabled={cameraStatus === 'checking'}
              style={{ whiteSpace: 'nowrap', marginLeft: 16 }}
            >
              {cameraStatus === 'checking' ? 'Checking…' : 'Allow camera'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div style={{
          background: 'var(--red-bg)', color: 'var(--red)',
          borderRadius: 'var(--radius-sm)', padding: '10px 14px',
          fontSize: 13, marginBottom: 16,
        }}>
          {error}
        </div>
      )}

      <button
        className="primary"
        onClick={handleStart}
        style={{ width: '100%', padding: '12px', fontSize: 15 }}
      >
        Start session →
      </button>

      <p style={{ marginTop: 14, fontSize: 11, color: 'var(--text-3)', textAlign: 'center' }}>
        All mood data is processed locally. No video is stored or transmitted.
      </p>
    </div>
  )
}

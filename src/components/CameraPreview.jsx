/**
 * CameraPreview.jsx
 *
 * Shows a live webcam thumbnail from the face tracker's video element.
 * Displays a green "Tracking" dot or a warning if no face is detected.
 * Collapsible — clicking it toggles the preview size.
 *
 * Props:
 *   engineRef  : React ref to MoodEngine instance
 *   isReady    : boolean
 *   moodState  : MoodState (for face detection status)
 */

import { useState, useEffect, useRef } from 'react'

export default function CameraPreview({ engineRef, isReady, moodState }) {
  const [collapsed, setCollapsed] = useState(false)
  const containerRef = useRef(null)

  // Attach the engine's video element to our container
  useEffect(() => {
    if (!isReady || !containerRef.current) return

    const engine = engineRef?.current
    if (!engine) return

    const videoEl = engine.getVideoElement()
    if (!videoEl || !containerRef.current) return

    // Clone display video (engine's video is hidden; we show a clone)
    const displayVideo = document.createElement('video')
    displayVideo.srcObject = videoEl.srcObject
    displayVideo.autoplay  = true
    displayVideo.muted     = true
    displayVideo.playsInline = true
    displayVideo.style.cssText = `
      width: 100%; height: 100%;
      object-fit: cover;
      border-radius: 8px;
      transform: scaleX(-1);
    `

    containerRef.current.innerHTML = ''
    containerRef.current.appendChild(displayVideo)

    return () => {
      displayVideo.srcObject = null
    }
  }, [isReady])

  const faceDetected = moodState?.faceDetected
  const dotColor = !isReady ? 'var(--text-3)' : faceDetected ? 'var(--teal)' : '#BA7517'
  const dotLabel = !isReady ? 'Loading…' : faceDetected ? 'Tracking' : 'No face detected'

  return (
    <div className="card">
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: collapsed ? 0 : 12, cursor: 'pointer' }}
        onClick={() => setCollapsed((c) => !c)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Status dot */}
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: dotColor,
            boxShadow: faceDetected && isReady ? `0 0 0 3px ${dotColor}22` : 'none',
          }} />
          <span style={{ fontWeight: 500, fontSize: 14 }}>Camera</span>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{dotLabel}</span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-3)' }}>
          {collapsed ? 'Show ↓' : 'Hide ↑'}
        </span>
      </div>

      {!collapsed && (
        <>
          <div
            ref={containerRef}
            style={{
              width: '100%', height: 140,
              background: 'var(--bg)',
              borderRadius: 8,
              overflow: 'hidden',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {!isReady && (
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                Waiting for camera…
              </span>
            )}
          </div>

          {/* Signal breakdown */}
          {isReady && moodState?.signals && (
            <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <SignalRow label="Fatigue (EAR)"   value={moodState.signals._earScore       ?? 0} />
              <SignalRow label="Blink rate"       value={moodState.signals._blinkRateScore ?? 0} />
              <SignalRow label="Gaze drift"       value={moodState.signals.gazeScore       ?? 0} />
              <SignalRow label="Posture"          value={moodState.signals.postureScore    ?? 0} />
              <SignalRow label="Typing"           value={moodState.signals.typingScore     ?? 0} />
              {moodState.signals._avgEAR != null && (
                <div style={{ fontSize: 11, color: 'var(--text-3)', gridColumn: '1/-1', marginTop: 2 }}>
                  EAR: {moodState.signals._avgEAR} · Blinks/min: {moodState.signals._blinkRate ?? 0}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function SignalRow({ label, value }) {
  const color = value <= 30 ? 'var(--teal)' : value <= 60 ? '#BA7517' : 'var(--red)'
  return (
    <div style={{ fontSize: 11 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-3)', marginBottom: 2 }}>
        <span>{label}</span>
        <span style={{ color }}>{value}</span>
      </div>
      <div className="bar-bg">
        <div className="bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  )
}

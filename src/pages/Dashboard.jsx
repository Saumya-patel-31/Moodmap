/**
 * Dashboard.jsx
 *
 * The main study screen. Assembles all components and wires up hooks.
 * Subscribes to useMoodScore and passes mood data down as props.
 */

import { useEffect } from 'react'
import { useMoodScore }       from '../hooks/useMoodScore.js'
import { useSessionTimer, formatTime } from '../hooks/useSessionTimer.js'
import { useTaskQueue }       from '../hooks/useTaskQueue.js'
import { useAmbientAudio }    from '../hooks/useAmbientAudio.js'
import { useSessionHistory }  from '../hooks/useSessionHistory.js'
import { avgFocusScore }      from '../utils/scoring.js'

import MoodMeter     from '../components/MoodMeter.jsx'
import TaskQueue     from '../components/TaskQueue.jsx'
import BreakAlert    from '../components/BreakAlert.jsx'
import MoodGraph     from '../components/MoodGraph.jsx'
import EnvControls   from '../components/EnvControls.jsx'
import CameraPreview from '../components/CameraPreview.jsx'
import PrivacyBadge  from '../components/PrivacyBadge.jsx'

export default function Dashboard({ config, onEnd }) {
  const { moodState, history, engineRef, isReady, error } = useMoodScore()
  const timer   = useSessionTimer(config?.breakMins ?? 25)
  const queue   = useTaskQueue(config?.tasks ?? [])
  const audio   = useAmbientAudio(moodState)
  const history_ = useSessionHistory()

  // Start timer when engine is ready
  useEffect(() => {
    if (isReady) timer.startTimer()
  }, [isReady])

  // Reorder tasks whenever mood changes
  useEffect(() => {
    if (moodState.timestamp) {
      queue.reorderForMood(moodState)
    }
  }, [moodState.state])

  // Force break when burnout detected
  useEffect(() => {
    if (queue.forceBreak) {
      timer.pauseTimer()
    }
  }, [queue.forceBreak])

  function handleEndSession() {
    timer.pauseTimer()
    history_.saveSession({
      elapsedSeconds: timer.elapsedSeconds,
      avgFocusScore:  avgFocusScore(history),
      peakState:      moodState.state,
      tasksCompleted: queue.completedTasks.length,
      subjects:       [...new Set(queue.completedTasks.map((t) => t.subject).filter(Boolean))],
      moodHistory:    history,
    })
    onEnd()
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 20px' }}>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <span style={{ fontWeight: 500, fontSize: 17 }}>MoodMap</span>
          <span style={{ color: 'var(--text-3)', fontSize: 13, marginLeft: 12 }}>
            {config?.name || 'Student'} · {formatTime(timer.elapsedSeconds)} elapsed
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <PrivacyBadge />
          {!isReady && !error && (
            <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Loading models…</span>
          )}
          {error && (
            <span style={{ fontSize: 12, color: 'var(--red)' }}>{error}</span>
          )}
          <button onClick={handleEndSession} className="danger">End session</button>
        </div>
      </div>

      {/* Break alert (shown when break is due or burnout) */}
      {(timer.isBreakDue || queue.forceBreak) && (
        <BreakAlert
          forced={queue.forceBreak}
          onDismiss={() => {
            timer.dismissBreak()
            if (queue.forceBreak) timer.startTimer()
          }}
        />
      )}

      {/* Planner message */}
      {queue.plannerMessage && (
        <div style={{
          background: 'var(--amber-bg)', color: 'var(--amber)',
          border: '0.5px solid var(--amber)', borderRadius: 'var(--radius-md)',
          padding: '10px 16px', fontSize: 13, marginBottom: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span>⚡ {queue.plannerMessage}</span>
        </div>
      )}

      {/* Metric cards */}
      <MoodMeter moodState={moodState} breakInSeconds={timer.breakInSeconds} />

      {/* Main content grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
        <TaskQueue
          tasks={queue.tasks}
          onComplete={queue.completeTask}
        />
        <MoodGraph history={history} />
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
        <EnvControls audio={audio} moodState={moodState} />
        <CameraPreview engineRef={engineRef} isReady={isReady} moodState={moodState} />
      </div>

    </div>
  )
}

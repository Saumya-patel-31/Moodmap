/**
 * MoodMeter.jsx
 *
 * Displays the four live metric cards:
 *   Focus score · Stress level · Fatigue index · Next break in
 *
 * Props:
 *   moodState      : MoodState object from useMoodScore
 *   breakInSeconds : number from useSessionTimer
 */

import { stateLabel } from '../utils/scoring.js'
import { formatTime } from '../hooks/useSessionTimer.js'

export default function MoodMeter({ moodState, breakInSeconds }) {
  const focusScore  = 100 - moodState.score
  const stressScore = moodState.signals.gazeScore ?? 0
  const fatigue     = moodState.signals.blinkFatigue ?? 0
  const { label: stateText } = stateLabel(moodState.state)

  function barColor(val) {
    if (val <= 40) return 'var(--teal)'
    if (val <= 70) return '#BA7517'
    return 'var(--red)'
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>

      <MetricCard
        label="Focus score"
        value={focusScore}
        unit="/100"
        subtext={stateText}
        barVal={focusScore}
        barColor={barColor(100 - focusScore)}
        invertBar
      />

      <MetricCard
        label="Stress level"
        value={stressScore}
        unit="/100"
        subtext={stressScore < 30 ? 'Calm' : stressScore < 60 ? 'Mild tension' : 'High stress'}
        barVal={stressScore}
        barColor={barColor(stressScore)}
      />

      <MetricCard
        label="Fatigue index"
        value={fatigue}
        unit="/100"
        subtext={fatigue < 30 ? 'Feeling sharp' : fatigue < 60 ? 'Moderate' : 'Tired'}
        barVal={fatigue}
        barColor={barColor(fatigue)}
      />

      <MetricCard
        label="Next break in"
        value={formatTime(breakInSeconds)}
        unit=""
        subtext={breakInSeconds <= 300 ? 'Almost time!' : 'Keep going'}
        barVal={Math.max(0, 100 - (breakInSeconds / 1500) * 100)}
        barColor="var(--blue)"
      />

    </div>
  )
}

function MetricCard({ label, value, unit, subtext, barVal, barColor, invertBar }) {
  const displayVal = invertBar ? 100 - (100 - value) : value
  const barWidth   = typeof value === 'number' ? Math.min(Math.max(barVal, 0), 100) : 50

  return (
    <div className="card">
      <div className="label">{label}</div>
      <div style={{ fontSize: 22, fontWeight: 500, marginTop: 2 }}>
        {value}
        {unit && <span style={{ fontSize: 13, color: 'var(--text-2)', marginLeft: 2 }}>{unit}</span>}
      </div>
      <div className="bar-bg">
        <div className="bar-fill" style={{ width: `${barWidth}%`, background: barColor }} />
      </div>
      <div className="small muted" style={{ marginTop: 5 }}>{subtext}</div>
    </div>
  )
}

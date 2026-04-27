/**
 * WeeklyReview.jsx
 *
 * Shows stored session history with a Chart.js bar chart of daily focus
 * scores and derived insights (best focus time, top subject, etc.)
 */

import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { useSessionHistory } from '../hooks/useSessionHistory.js'

Chart.register(...registerables)

export default function WeeklyReview({ onNewSession }) {
  const { sessions, getInsights, clearSessions } = useSessionHistory()
  const chartRef = useRef(null)
  const chartInstance = useRef(null)
  const insights = getInsights()

  useEffect(() => {
    if (!chartRef.current || sessions.length === 0) return

    const last7 = sessions.slice(-7)
    const labels = last7.map((s) =>
      new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    )
    const focusScores = last7.map((s) => s.avgFocusScore)
    const durations   = last7.map((s) => s.durationMins)

    chartInstance.current?.destroy()
    chartInstance.current = new Chart(chartRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Avg focus score',
            data: focusScores,
            backgroundColor: 'rgba(29,158,117,0.7)',
            borderColor: '#1D9E75',
            borderWidth: 1,
            borderRadius: 4,
            yAxisID: 'y',
          },
          {
            label: 'Session duration (min)',
            data: durations,
            backgroundColor: 'rgba(83,74,183,0.25)',
            borderColor: '#534AB7',
            borderWidth: 1,
            borderRadius: 4,
            type: 'line',
            yAxisID: 'y2',
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 } } },
          tooltip: { mode: 'index' },
        },
        scales: {
          y:  { min: 0, max: 100, title: { display: true, text: 'Focus score' } },
          y2: { position: 'right', title: { display: true, text: 'Duration (min)' }, grid: { drawOnChartArea: false } },
        },
      },
    })
  }, [sessions])

  function handleClear() {
    if (window.confirm('Clear all session history?')) clearSessions()
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 500, marginBottom: 4 }}>Weekly review</h1>
          <p style={{ color: 'var(--text-2)', fontSize: 14 }}>
            {sessions.length} session{sessions.length !== 1 ? 's' : ''} recorded
          </p>
        </div>
        <button className="primary" onClick={onNewSession}>New session →</button>
      </div>

      {sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-2)' }}>
          <p style={{ fontSize: 15, marginBottom: 8 }}>No sessions yet.</p>
          <p style={{ fontSize: 13 }}>Complete your first session to see insights here.</p>
        </div>
      ) : (
        <>
          {/* Insight cards */}
          {insights && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
              <StatCard label="Sessions" value={insights.sessionCount} />
              <StatCard label="Avg focus" value={`${insights.avgFocus}`} unit="/100" />
              <StatCard label="Total study" value={insights.totalHours} unit="hrs" />
              <StatCard
                label="Best focus hour"
                value={insights.bestHour != null
                  ? `${insights.bestHour % 12 || 12}${insights.bestHour < 12 ? 'am' : 'pm'}`
                  : '—'}
              />
            </div>
          )}

          {insights?.topSubject && (
            <div className="card" style={{ marginBottom: 20, fontSize: 14 }}>
              Most studied subject: <strong>{insights.topSubject}</strong>
              {insights.bestHour != null && (
                <> · You tend to focus best around <strong>
                  {insights.bestHour % 12 || 12}{insights.bestHour < 12 ? 'am' : 'pm'}
                </strong></>
              )}
            </div>
          )}

          {/* Chart */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>
              Focus score — last {Math.min(sessions.length, 7)} sessions
            </div>
            <canvas ref={chartRef} height={180} />
          </div>

          {/* Session list */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Session log</div>
            {[...sessions].reverse().slice(0, 10).map((s) => (
              <div key={s.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 0', borderBottom: '0.5px solid var(--border)',
                fontSize: 13,
              }}>
                <div>
                  <span style={{ fontWeight: 500 }}>
                    {new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <span style={{ color: 'var(--text-3)', marginLeft: 10 }}>
                    {s.subjects?.join(', ') || 'General'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 16, color: 'var(--text-2)' }}>
                  <span>{s.durationMins} min</span>
                  <span style={{ color: 'var(--teal)', fontWeight: 500 }}>{s.avgFocusScore}/100 focus</span>
                  <span>{s.tasksCompleted} tasks done</span>
                </div>
              </div>
            ))}
          </div>

          <button onClick={handleClear} className="danger" style={{ fontSize: 12 }}>
            Clear all history
          </button>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, unit }) {
  return (
    <div className="card" style={{ background: 'var(--bg)' }}>
      <div className="label">{label}</div>
      <div style={{ fontSize: 22, fontWeight: 500 }}>
        {value}
        {unit && <span style={{ fontSize: 13, color: 'var(--text-2)', marginLeft: 3 }}>{unit}</span>}
      </div>
    </div>
  )
}

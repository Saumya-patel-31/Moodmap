/**
 * MoodGraph.jsx
 *
 * Live Chart.js line chart showing focus and stress trends
 * over the current session. Updates when history array changes.
 *
 * Props:
 *   history : MoodState[] from useMoodScore
 */

import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

export default function MoodGraph({ history }) {
  const canvasRef      = useRef(null)
  const chartInstance  = useRef(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const labels      = history.map((_, i) => `${i * 0.5}m`)
    const focusData   = history.map((h) => 100 - h.score)
    const stressData  = history.map((h) => h.signals.gazeScore ?? 0)

    if (chartInstance.current) {
      chartInstance.current.data.labels             = labels
      chartInstance.current.data.datasets[0].data   = focusData
      chartInstance.current.data.datasets[1].data   = stressData
      chartInstance.current.update('none')  // no animation on live updates
      return
    }

    chartInstance.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Focus',
            data: focusData,
            borderColor: '#1D9E75',
            backgroundColor: 'rgba(29,158,117,0.08)',
            borderWidth: 1.5,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
          },
          {
            label: 'Stress',
            data: stressData,
            borderColor: '#E24B4A',
            backgroundColor: 'rgba(226,75,74,0.06)',
            borderWidth: 1.5,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { size: 11 }, boxWidth: 12, padding: 12 },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${Math.round(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            ticks: { font: { size: 11 }, maxTicksLimit: 8 },
            grid: { display: false },
          },
          y: {
            min: 0, max: 100,
            ticks: { font: { size: 11 }, stepSize: 25 },
            grid: { color: 'rgba(128,128,128,0.1)' },
          },
        },
      },
    })

    return () => {
      chartInstance.current?.destroy()
      chartInstance.current = null
    }
  }, [history])

  return (
    <div className="card">
      <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 12 }}>
        Mood trend
        <span style={{ fontWeight: 400, fontSize: 12, color: 'var(--text-3)', marginLeft: 8 }}>
          last {history.length} readings
        </span>
      </div>
      <div style={{ position: 'relative', height: 160 }}>
        {history.length < 2 ? (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-3)', fontSize: 13,
          }}>
            Collecting data…
          </div>
        ) : (
          <canvas ref={canvasRef} />
        )}
      </div>
    </div>
  )
}

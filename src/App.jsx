import { useState } from 'react'
import Setup from './pages/Setup.jsx'
import Dashboard from './pages/Dashboard.jsx'
import WeeklyReview from './pages/WeeklyReview.jsx'

// Simple in-app router — no react-router needed for a hackathon
export default function App() {
  const [page, setPage] = useState('setup') // 'setup' | 'dashboard' | 'review'
  const [sessionConfig, setSessionConfig] = useState(null)

  function handleSessionStart(config) {
    setSessionConfig(config)
    setPage('dashboard')
  }

  function handleSessionEnd() {
    setPage('review')
  }

  function handleNewSession() {
    setSessionConfig(null)
    setPage('setup')
  }

  return (
    <div className="app">
      {page === 'setup' && (
        <Setup onStart={handleSessionStart} onReview={() => setPage('review')} />
      )}
      {page === 'dashboard' && (
        <Dashboard config={sessionConfig} onEnd={handleSessionEnd} />
      )}
      {page === 'review' && (
        <WeeklyReview onNewSession={handleNewSession} />
      )}
    </div>
  )
}

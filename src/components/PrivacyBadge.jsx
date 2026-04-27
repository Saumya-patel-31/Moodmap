/**
 * PrivacyBadge.jsx
 *
 * Small pill badge that reassures users their camera data never leaves
 * the browser. Expands on hover to show more detail.
 */

import { useState } from 'react'

export default function PrivacyBadge() {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '4px 10px',
        borderRadius: 20,
        border: '0.5px solid var(--border-md)',
        background: 'var(--bg)',
        fontSize: 11,
        color: 'var(--text-2)',
        cursor: 'default',
        transition: 'all 0.2s',
        userSelect: 'none',
      }}
    >
      {/* Lock icon (SVG) */}
      <svg width="10" height="12" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="1" y="5" width="8" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
        <path d="M3 5V3.5a2 2 0 0 1 4 0V5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      </svg>

      <span>
        {expanded
          ? 'Camera processed locally — no video leaves your browser'
          : 'Local only'}
      </span>
    </div>
  )
}

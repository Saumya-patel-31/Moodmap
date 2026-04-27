/**
 * EnvControls.jsx
 *
 * Music / ambient sound controls. Shows which track is playing and why,
 * lets the user override, and exposes a volume slider.
 *
 * Props:
 *   audio      : object from useAmbientAudio
 *   moodState  : MoodState from useMoodScore
 */

import { getTrackReason } from '../utils/musicMap.js'
import { ambientTracks }  from '../data/ambientTracks.js'

export default function EnvControls({ audio, moodState }) {
  const { currentTrack, isPlaying, volume, audioError, setTrack, setVolume, toggle } = audio
  const reason = getTrackReason(moodState?.state)

  return (
    <div className="card">
      <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 14 }}>
        Environment
      </div>

      {/* Track buttons */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {ambientTracks.map((track) => {
          const isActive = currentTrack === track.id
          return (
            <button
              key={track.id}
              onClick={() => setTrack(track.id)}
              style={{
                fontSize: 12,
                padding: '6px 14px',
                borderColor: isActive ? 'var(--purple)' : undefined,
                background:  isActive ? 'var(--purple-bg)' : undefined,
                color:       isActive ? 'var(--purple)' : undefined,
              }}
            >
              {track.label}
              {isActive && isPlaying && (
                <span style={{ marginLeft: 5, fontSize: 10 }}>▶</span>
              )}
            </button>
          )
        })}

        <button
          onClick={toggle}
          style={{ fontSize: 12, padding: '6px 14px', marginLeft: 'auto' }}
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>
      </div>

      {/* Volume */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: 'var(--text-3)', minWidth: 52 }}>Volume</span>
        <input
          type="range"
          min={0} max={100} step={5}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <span style={{ fontSize: 12, color: 'var(--text-2)', minWidth: 30, textAlign: 'right' }}>
          {volume}
        </span>
      </div>

      {/* Audio error */}
      {audioError && (
        <div style={{
          fontSize: 12, color: 'var(--red)',
          background: 'var(--red-bg)',
          borderRadius: 'var(--radius-sm)',
          padding: '7px 10px',
          marginBottom: 10,
        }}>
          {audioError}
        </div>
      )}

      {/* Mood-based suggestion */}
      {reason && (
        <div style={{ fontSize: 12, color: 'var(--text-3)', borderTop: '0.5px solid var(--border)', paddingTop: 10 }}>
          {reason}
        </div>
      )}
    </div>
  )
}

/**
 * useAmbientAudio.js
 *
 * Manages ambient background audio using plain HTML5 Audio.
 * Tone.js was replaced because:
 *   - Tone.loaded() blocked on ALL players globally
 *   - Stale closure bugs with isPlaying inside async callbacks
 *   - Browser autoplay policy required extra Tone.start() ceremony
 *
 * HTML5 Audio plays immediately on user gesture, loops natively,
 * and has no async loading chain to get stuck in.
 *
 * Returns:
 *   currentTrack   : track id string ('lofi' | 'nature' | 'silence')
 *   isPlaying      : boolean
 *   volume         : 0–100
 *   audioError     : string | null — set if file is missing
 *   setTrack(id)   : manually select a track (sets manual override)
 *   setVolume(n)   : 0–100
 *   toggle()       : play/pause — MUST be called from a user gesture (button click)
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { getMoodTrack } from '../utils/musicMap.js'
import { ambientTracks } from '../data/ambientTracks.js'

export function useAmbientAudio(moodState) {
  const [currentTrack, setCurrentTrackState] = useState('lofi')
  const [isPlaying, setIsPlaying]            = useState(false)
  const [volume, setVolumeState]             = useState(60)
  const [manualOverride, setManualOverride]  = useState(false)
  const [audioError, setAudioError]          = useState(null)

  // Single Audio element ref — we reuse it, just swap src
  const audioRef = useRef(null)

  // Create the Audio element once on mount
  useEffect(() => {
    const audio  = new Audio()
    audio.loop   = true
    audio.volume = 0.6  // matches default volume of 60

    audio.addEventListener('error', () => {
      const src = audio.src.replace(window.location.origin, '')
      setAudioError(
        `Could not load "${src}". Make sure the file exists in public/audio/ and is a valid MP3.`
      )
      setIsPlaying(false)
    })

    audio.addEventListener('playing', () => {
      setIsPlaying(true)
      setAudioError(null)
    })

    audio.addEventListener('pause', () => setIsPlaying(false))

    audioRef.current = audio

    // Set initial track src (don't play yet — wait for user gesture)
    const initial = ambientTracks.find((t) => t.id === 'lofi')
    if (initial?.url) audio.src = initial.url

    return () => {
      audio.pause()
      audio.src = ''
      audioRef.current = null
    }
  }, [])

  // Auto-switch track when mood changes (unless user manually chose one)
  useEffect(() => {
    if (!moodState || manualOverride) return
    const recommended = getMoodTrack(moodState.state)
    if (recommended !== currentTrack) {
      _switchTrack(recommended, isPlaying)
      setCurrentTrackState(recommended)
    }
  }, [moodState?.state])

  // Keep Audio element volume in sync with state
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100
    }
  }, [volume])

  // ── Internal track switcher ────────────────────────────────────────

  function _switchTrack(trackId, shouldPlay) {
    const audio = audioRef.current
    if (!audio) return

    if (trackId === 'silence') {
      audio.pause()
      audio.src = ''
      setIsPlaying(false)
      return
    }

    const track = ambientTracks.find((t) => t.id === trackId)
    if (!track?.url) return

    const wasAtStart = audio.currentTime === 0
    audio.pause()
    audio.src         = track.url
    audio.currentTime = 0

    if (shouldPlay) {
      // play() returns a Promise — catch AbortError from rapid switches
      audio.play().catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('useAmbientAudio: play failed', err.message)
        }
      })
    }
  }

  // ── Public API ────────────────────────────────────────────────────

  /**
   * Manually select a track. Must be called from a button click handler
   * so the browser allows audio playback.
   */
  const setTrack = useCallback((id) => {
    setManualOverride(true)
    setCurrentTrackState(id)
    setAudioError(null)

    if (id === 'silence') {
      audioRef.current?.pause()
      setIsPlaying(false)
      return
    }

    const track = ambientTracks.find((t) => t.id === id)
    if (!track?.url || !audioRef.current) return

    const audio = audioRef.current
    audio.pause()
    audio.src         = track.url
    audio.currentTime = 0

    // Always start playing when user explicitly picks a track
    audio.play().catch((err) => {
      if (err.name === 'NotAllowedError') {
        setAudioError('Click Play to start audio — browser requires a user interaction first.')
      } else if (err.name !== 'AbortError') {
        console.warn('useAmbientAudio: play failed', err.message)
      }
    })
  }, [])

  /**
   * Toggle play/pause. Call this directly from a button onClick.
   */
  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (currentTrack === 'silence') return

    if (audio.paused) {
      // If no src set yet, load the current track
      if (!audio.src || audio.src === window.location.href) {
        const track = ambientTracks.find((t) => t.id === currentTrack)
        if (track?.url) audio.src = track.url
      }
      audio.play().catch((err) => {
        if (err.name === 'NotAllowedError') {
          setAudioError('Browser blocked autoplay. Click Play again.')
        } else if (err.name !== 'AbortError') {
          console.warn('useAmbientAudio toggle error:', err.message)
        }
      })
    } else {
      audio.pause()
    }
  }, [currentTrack])

  const setVolume = useCallback((val) => {
    setVolumeState(val)
  }, [])

  return { currentTrack, isPlaying, volume, audioError, setTrack, setVolume, toggle }
}

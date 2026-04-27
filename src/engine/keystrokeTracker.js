/**
 * keystrokeTracker.js
 *
 * Attaches a global keydown listener and computes a fatigue signal
 * from typing rhythm (inter-keystroke interval).
 *
 * Key fixes:
 *   - Short 15s rolling window so score reacts within seconds
 *   - When idle (no keys for >8s), score decays back toward neutral (20)
 *     rather than staying stuck at whatever it was
 *   - Exponential moving average smooths out bursts without lag
 */

const WINDOW_SECONDS  = 15    // short rolling window — reacts fast
const IDLE_TIMEOUT_MS = 8000  // if no key for 8s, start decaying toward neutral
const NEUTRAL_SCORE   = 20    // resting score when user is just reading
const HEALTHY_IKI_MS  = 180   // avg IKI for a focused typist (ms)
const FATIGUED_IKI_MS = 700   // avg IKI for a very fatigued typist (ms)
const EMA_ALPHA       = 0.35  // smoothing factor — higher = more reactive

export class KeystrokeTracker {
  constructor() {
    this._timestamps  = []
    this._handler     = null
    this._active      = false
    this._smoothed    = NEUTRAL_SCORE   // exponential moving average
    this._lastKeyTime = null
  }

  start() {
    this._handler = (e) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return
      this._timestamps.push(Date.now())
      this._lastKeyTime = Date.now()
    }
    window.addEventListener('keydown', this._handler)
    this._active = true
  }

  stop() {
    if (this._handler) {
      window.removeEventListener('keydown', this._handler)
      this._handler = null
    }
    this._active = false
  }

  /**
   * Returns a fatigue score 0–100.
   * Decays back toward NEUTRAL_SCORE when the user is idle (just reading).
   * Smoothed with EMA so it doesn't spike on a single slow keystroke.
   */
  getTypingScore() {
    this._pruneOldTimestamps()

    const now     = Date.now()
    const isIdle  = !this._lastKeyTime || (now - this._lastKeyTime) > IDLE_TIMEOUT_MS
    const hasData = this._timestamps.length >= 3

    let rawScore

    if (isIdle) {
      // User is reading / thinking — gently decay toward neutral
      rawScore = NEUTRAL_SCORE
    } else if (!hasData) {
      rawScore = NEUTRAL_SCORE
    } else {
      const avgIKI = this._computeAverageIKI()
      const clamped = Math.min(Math.max(avgIKI, HEALTHY_IKI_MS), FATIGUED_IKI_MS)
      rawScore = ((clamped - HEALTHY_IKI_MS) / (FATIGUED_IKI_MS - HEALTHY_IKI_MS)) * 100
    }

    // Exponential moving average — smooths without sticking
    this._smoothed = EMA_ALPHA * rawScore + (1 - EMA_ALPHA) * this._smoothed

    return Math.round(this._smoothed)
  }

  getKeystrokeCount() {
    this._pruneOldTimestamps()
    return this._timestamps.length
  }

  // ── Private ───────────────────────────────────────────────────────

  _pruneOldTimestamps() {
    const cutoff = Date.now() - WINDOW_SECONDS * 1000
    this._timestamps = this._timestamps.filter((t) => t >= cutoff)
  }

  _computeAverageIKI() {
    if (this._timestamps.length < 2) return FATIGUED_IKI_MS

    // Only use the 10 most recent keystrokes — avoids stale data in window
    const recent = this._timestamps.slice(-10)
    let totalIKI = 0
    for (let i = 1; i < recent.length; i++) {
      totalIKI += recent[i] - recent[i - 1]
    }
    return totalIKI / (recent.length - 1)
  }
}

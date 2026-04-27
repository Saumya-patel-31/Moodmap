/**
 * moodEngine.js
 *
 * Aggregates signals from FaceTracker, KeystrokeTracker, and (optionally)
 * SerialBridge into a single MoodState object every EMIT_INTERVAL_MS.
 *
 * Signal weights:
 *   Blink rate   : 0.30
 *   Gaze drift   : 0.30
 *   Posture lean : 0.25
 *   Typing speed : 0.15
 *
 * Score 0–30   → "zone"      (focused, keep going)
 * Score 31–60  → "drifting"  (mild nudge)
 * Score 61–80  → "stressed"  (task swap)
 * Score 81–100 → "burnout"   (force break)
 *
 * Usage:
 *   const engine = new MoodEngine()
 *   await engine.init()
 *   engine.start((moodState) => console.log(moodState))
 *   engine.stop()
 */

import { FaceTracker }       from './faceTracker.js'
import { KeystrokeTracker }  from './keystrokeTracker.js'
import { weightedScore, scoreToState } from '../utils/scoring.js'

const EMIT_INTERVAL_MS   = 5_000   // emit a MoodState every 5 seconds
const HEALTHY_BLINK_RATE = 15      // blinks/min — healthy baseline
const HEALTHY_EAR        = 0.28    // healthy eye openness (Eye Aspect Ratio)
const EMA_ALPHA          = 0.25    // per-signal smoothing factor

export class MoodEngine {
  constructor() {
    this.faceTracker      = new FaceTracker()
    this.keystrokeTracker = new KeystrokeTracker()
    this.serialBridge     = null

    this._latestSignals = {
      blinkRate:    HEALTHY_BLINK_RATE,
      avgEAR:       HEALTHY_EAR,
      gazeScore:    0,
      postureScore: 0,
      faceDetected: false,
    }

    this._emitIntervalId  = null
    this._callback        = null
    this._history         = []

    // Per-signal EMAs — start at calm baseline so nothing spikes on load
    this._emaFatigue  = 20
    this._emaGaze     = 0
    this._emaPosture  = 0
    this._emaTyping   = 20
  }

  async init() {
    await this.faceTracker.init()
  }

  setHardwareBridge(bridge) {
    this.serialBridge = bridge
  }

  start(callback) {
    this._callback = callback
    this.keystrokeTracker.start()

    // FaceTracker updates _latestSignals on every detection frame
    this.faceTracker.start((signals) => {
      this._latestSignals = signals
    })

    // Emit a full MoodState on the interval
    this._emitIntervalId = setInterval(() => {
      this._emit()
    }, EMIT_INTERVAL_MS)

    // Emit immediately so the dashboard isn't blank for the first 30s
    setTimeout(() => this._emit(), 2000)
  }

  stop() {
    this.faceTracker.stop()
    this.keystrokeTracker.stop()
    if (this._emitIntervalId) {
      clearInterval(this._emitIntervalId)
      this._emitIntervalId = null
    }
  }

  getHistory() {
    return [...this._history]
  }

  getVideoElement() {
    return this.faceTracker.getVideoElement()
  }

  // ── Private ───────────────────────────────────────────────────────

  _emit() {
    const { blinkRate, avgEAR, gazeScore, postureScore, faceDetected } = this._latestSignals
    const typingScore = this.keystrokeTracker.getTypingScore()

    // ── Fatigue signal ───────────────────────────────────────────────
    // Blend two sub-signals so fatigue is responsive even before
    // enough blinks have accumulated for a reliable rate estimate.
    //
    // Sub-signal A: blink rate (0–100). Only meaningful after ~30s of
    // detection. When no face is detected we treat it as neutral (20),
    // NOT as max fatigue — the camera may just be looking away briefly.
    let blinkRateScore
    if (!faceDetected || blinkRate <= 0) {
      blinkRateScore = 20   // neutral — not enough data yet
    } else if (blinkRate >= HEALTHY_BLINK_RATE) {
      blinkRateScore = 0    // blinking normally — not tired
    } else {
      // Linearly map 0–15 blinks/min to 100–0 fatigue
      blinkRateScore = Math.round((1 - blinkRate / HEALTHY_BLINK_RATE) * 100)
    }

    // Sub-signal B: EAR (eye openness). Works frame-by-frame — no
    // accumulation needed. Low EAR = droopy eyes = tired.
    // Healthy EAR ~0.28. Droopy/tired EAR ~0.18 or below.
    let earScore
    if (!faceDetected || avgEAR == null) {
      earScore = 20   // neutral when no face
    } else {
      const EAR_TIRED  = 0.18
      const EAR_AWAKE  = HEALTHY_EAR
      if (avgEAR >= EAR_AWAKE) {
        earScore = 0
      } else if (avgEAR <= EAR_TIRED) {
        earScore = 100
      } else {
        earScore = Math.round((1 - (avgEAR - EAR_TIRED) / (EAR_AWAKE - EAR_TIRED)) * 100)
      }
    }

    // Blend: EAR is weighted more heavily because it reacts instantly;
    // blink rate contributes once it has data (after ~30s)
    const rawFatigue = earScore * 0.6 + blinkRateScore * 0.4

    // ── Per-signal EMA smoothing ─────────────────────────────────────
    // Each signal smooths independently → each can recover independently
    this._emaFatigue = EMA_ALPHA * rawFatigue  + (1 - EMA_ALPHA) * this._emaFatigue
    this._emaGaze    = EMA_ALPHA * gazeScore   + (1 - EMA_ALPHA) * this._emaGaze
    this._emaPosture = EMA_ALPHA * postureScore + (1 - EMA_ALPHA) * this._emaPosture
    this._emaTyping  = EMA_ALPHA * typingScore  + (1 - EMA_ALPHA) * this._emaTyping

    // Optional hardware signal
    let envScore = 0
    if (this.serialBridge) {
      const env = this.serialBridge.getLatestReading()
      if (env) {
        const co2Score = Math.min(Math.max((env.co2 - 400) / 600 * 100, 0), 100)
        const luxScore = env.lux < 100 ? 40 : 0
        envScore = (co2Score + luxScore) / 2
      }
    }

    const signals = {
      blinkFatigue: Math.round(this._emaFatigue),
      gazeScore:    Math.round(this._emaGaze),
      postureScore: Math.round(this._emaPosture),
      typingScore:  Math.round(this._emaTyping),
      envScore:     Math.round(envScore),
      // expose sub-signals for debugging in CameraPreview
      _earScore:       Math.round(earScore),
      _blinkRateScore: Math.round(blinkRateScore),
      _blinkRate:      blinkRate,
      _avgEAR:         avgEAR != null ? Math.round(avgEAR * 1000) / 1000 : null,
    }

    const score = weightedScore(signals)
    const state = scoreToState(score)

    const moodState = {
      score,
      state,
      signals,
      timestamp:   Date.now(),
      faceDetected,
    }

    this._history.push(moodState)
    if (this._history.length > 2160) this._history.shift() // 3hrs at 5s intervals

    if (this._callback) this._callback(moodState)
  }
}

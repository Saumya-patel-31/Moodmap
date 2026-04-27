/**
 * faceTracker.js
 *
 * Manages webcam access and runs face-api.js detection every 500ms.
 * Extracts three raw signals:
 *   - blinkRate    : estimated blinks per minute (low = fatigue)
 *   - gazeScore    : 0–100, how much eyes are drifting off-center
 *   - postureScore : 0–100, forward head lean angle
 *
 * Usage:
 *   const tracker = new FaceTracker()
 *   await tracker.init()
 *   tracker.start((signals) => console.log(signals))
 *   tracker.stop()
 */

import * as faceapi from 'face-api.js'

const MODEL_URL = '/face-api-models'
const DETECTION_INTERVAL_MS = 500

export class FaceTracker {
  constructor() {
    this.videoEl = null
    this.stream = null
    this.intervalId = null
    this.modelsLoaded = false

    // Rolling blink detection state
    this._prevEAR = null
    this._blinkCount = 0
    this._blinkWindowStart = Date.now()
    this._blinkRate = 15 // default healthy blink rate
  }

  async init() {
    // Load the three models we need
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
    ])
    this.modelsLoaded = true

    // Create hidden video element for the webcam feed
    this.videoEl = document.createElement('video')
    this.videoEl.setAttribute('autoplay', '')
    this.videoEl.setAttribute('muted', '')
    this.videoEl.setAttribute('playsinline', '')
    this.videoEl.style.position = 'absolute'
    this.videoEl.style.opacity = '0'
    this.videoEl.style.pointerEvents = 'none'
    this.videoEl.style.width = '320px'
    this.videoEl.style.height = '240px'
    document.body.appendChild(this.videoEl)

    // Request webcam access
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: 'user' },
      audio: false,
    })
    this.videoEl.srcObject = this.stream

    await new Promise((resolve) => {
      this.videoEl.onloadedmetadata = resolve
    })
  }

  start(callback) {
    if (!this.modelsLoaded) {
      console.warn('FaceTracker: models not loaded. Call init() first.')
      return
    }

    this.intervalId = setInterval(async () => {
      try {
        const detections = await faceapi
          .detectSingleFace(this.videoEl, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceExpressions()

        if (!detections) {
          // No face detected — return neutral signals
          callback({ blinkRate: this._blinkRate, gazeScore: 0, postureScore: 0, faceDetected: false })
          return
        }

        const landmarks    = detections.landmarks
        const expressions  = detections.expressions

        const blinkRate    = this._updateBlinkRate(landmarks)
        const avgEAR       = this._computeCurrentEAR(landmarks)  // raw eye openness this frame
        const gazeScore    = this._computeGazeScore(landmarks)
        const postureScore = this._computePostureScore(landmarks)

        callback({
          blinkRate,
          avgEAR,
          gazeScore,
          postureScore,
          expressions,
          faceDetected: true,
        })
      } catch (err) {
        // Detection errors are non-fatal — just skip this frame
        console.warn('FaceTracker detection error:', err.message)
      }
    }, DETECTION_INTERVAL_MS)
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop())
      this.stream = null
    }
    if (this.videoEl) {
      this.videoEl.remove()
      this.videoEl = null
    }
  }

  getVideoElement() {
    return this.videoEl
  }

  // ── Private helpers ──────────────────────────────────────────────

  /**
   * Returns the average EAR (Eye Aspect Ratio) for both eyes this frame.
   * This is the raw real-time eye openness — no accumulation needed.
   * Healthy awake value ~0.28. Droopy/tired ~0.18 or below.
   */
  _computeCurrentEAR(landmarks) {
    const leftEAR  = this._computeEAR(landmarks.getLeftEye())
    const rightEAR = this._computeEAR(landmarks.getRightEye())
    return Math.round(((leftEAR + rightEAR) / 2) * 1000) / 1000
  }

  /**
   * Eye Aspect Ratio (EAR) method for blink detection.
   * EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
   * A blink happens when EAR drops below 0.2 for 1-2 frames.
   */
  _computeEAR(eyePoints) {
    const dist = (a, b) =>
      Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2))

    const vertical1 = dist(eyePoints[1], eyePoints[5])
    const vertical2 = dist(eyePoints[2], eyePoints[4])
    const horizontal = dist(eyePoints[0], eyePoints[3])

    return (vertical1 + vertical2) / (2 * horizontal)
  }

  _updateBlinkRate(landmarks) {
    const leftEye  = landmarks.getLeftEye()
    const rightEye = landmarks.getRightEye()
    const avgEAR   = (this._computeEAR(leftEye) + this._computeEAR(rightEye)) / 2

    const BLINK_THRESHOLD  = 0.21
    const BLINK_WINDOW_MS  = 30_000   // rolling 30s window — reacts faster than 60s
    const EMA_ALPHA        = 0.25     // smooth blink rate changes

    const now = Date.now()

    // Detect blink (EAR crossing threshold downward)
    if (this._prevEAR !== null && this._prevEAR >= BLINK_THRESHOLD && avgEAR < BLINK_THRESHOLD) {
      this._blinkTimestamps = this._blinkTimestamps || []
      this._blinkTimestamps.push(now)
    }
    this._prevEAR = avgEAR

    // Prune blinks outside the rolling window
    this._blinkTimestamps = (this._blinkTimestamps || []).filter(
      (t) => now - t <= BLINK_WINDOW_MS
    )

    // Blinks per minute from the rolling window
    const windowMins   = BLINK_WINDOW_MS / 60_000
    const rawBlinkRate = this._blinkTimestamps.length / windowMins

    // EMA so rate doesn't jump wildly frame to frame
    if (!this._smoothedBlinkRate) this._smoothedBlinkRate = 15
    this._smoothedBlinkRate =
      EMA_ALPHA * rawBlinkRate + (1 - EMA_ALPHA) * this._smoothedBlinkRate

    this._blinkRate = Math.round(this._smoothedBlinkRate)
    return this._blinkRate
  }

  /**
   * Gaze score: measures how far the iris center deviates from the
   * eye bounding box center. Returns 0–100 (100 = max drift).
   */
  _computeGazeScore(landmarks) {
    const leftEye  = landmarks.getLeftEye()
    const rightEye = landmarks.getRightEye()

    const eyeCenterX = (
      leftEye[0].x + leftEye[3].x +
      rightEye[0].x + rightEye[3].x
    ) / 4

    const noseTip = landmarks.getNose()[3]

    // How far is the nose from the eye center line — proxy for gaze direction
    const deviation = Math.abs(noseTip.x - eyeCenterX)
    const eyeWidth  = Math.abs(leftEye[0].x - leftEye[3].x)

    const normalized = Math.min(deviation / eyeWidth, 1)
    return Math.round(normalized * 100)
  }

  /**
   * Posture score: measures forward head lean by comparing the
   * vertical position of the nose tip vs. the jaw center.
   * A significant downward shift = hunching forward.
   */
  _computePostureScore(landmarks) {
    const jaw      = landmarks.getJawOutline()
    const nose     = landmarks.getNose()
    const jawCenterY = (jaw[0].y + jaw[16].y) / 2
    const noseTipY   = nose[6].y

    const lean = noseTipY - jawCenterY
    // Normalize: a very large lean (~50px difference) = score 100
    const score = Math.min(Math.max(lean / 50, 0), 1)
    return Math.round(score * 100)
  }
}

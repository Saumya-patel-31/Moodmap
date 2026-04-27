/**
 * scoring.js
 *
 * Pure math functions for computing mood scores.
 * No side effects — easy to unit test.
 */

// Signal weights must sum to 1.0
const WEIGHTS = {
  blinkFatigue: 0.30,
  gazeScore:    0.30,
  postureScore: 0.25,
  typingScore:  0.15,
}

/**
 * Compute a weighted mood score 0–100 from raw signals.
 * Higher score = more distress / fatigue.
 * envScore is optional bonus signal from hardware.
 */
export function weightedScore(signals) {
  const { blinkFatigue, gazeScore, postureScore, typingScore, envScore = 0 } = signals

  const base =
    blinkFatigue * WEIGHTS.blinkFatigue +
    gazeScore    * WEIGHTS.gazeScore    +
    postureScore * WEIGHTS.postureScore +
    typingScore  * WEIGHTS.typingScore

  // Hardware env signal nudges the score by up to ±10 points
  const withEnv = base + envScore * 0.1

  return clampScore(Math.round(withEnv))
}

/**
 * Map a 0–100 score to a named mood state.
 */
export function scoreToState(score) {
  if (score <= 30) return 'zone'
  if (score <= 60) return 'drifting'
  if (score <= 80) return 'stressed'
  return 'burnout'
}

/**
 * Clamp a value to 0–100.
 */
export function clampScore(n) {
  return Math.min(Math.max(Math.round(n), 0), 100)
}

/**
 * Returns a human-readable label and color token for a mood state.
 */
export function stateLabel(state) {
  return {
    zone:     { label: 'In the zone',  color: 'teal'   },
    drifting: { label: 'Drifting',     color: 'amber'  },
    stressed: { label: 'Stressed',     color: 'coral'  },
    burnout:  { label: 'Burnt out',    color: 'red'    },
  }[state] || { label: 'Unknown', color: 'gray' }
}

/**
 * Given an array of MoodState history objects, compute average focus score.
 * "Focus score" is the inverse of the raw distress score.
 */
export function avgFocusScore(history) {
  if (!history || history.length === 0) return 0
  const sum = history.reduce((acc, s) => acc + (100 - s.score), 0)
  return Math.round(sum / history.length)
}

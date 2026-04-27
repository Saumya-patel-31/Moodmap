/**
 * musicMap.js
 *
 * Maps mood states to recommended ambient audio presets.
 * Used by useAmbientAudio for automatic track switching.
 */

const MOOD_TO_TRACK = {
  zone:     'lofi',     // focused → keep the productive vibe
  drifting: 'lofi',     // slight drift → stay consistent
  stressed: 'nature',   // stressed → switch to calming nature sounds
  burnout:  'silence',  // burnout → silence, force the break
}

/**
 * Returns the recommended track id for a given mood state.
 * @param {string} state - 'zone' | 'drifting' | 'stressed' | 'burnout'
 * @returns {string} track id
 */
export function getMoodTrack(state) {
  return MOOD_TO_TRACK[state] ?? 'lofi'
}

/**
 * Returns a human-friendly description of why a track was chosen.
 */
export function getTrackReason(state) {
  return {
    zone:     'Lo-fi beats to maintain your focus flow.',
    drifting: 'Lo-fi beats to help you refocus.',
    stressed: 'Nature sounds switched on to help you calm down.',
    burnout:  'Music paused — time to fully step away.',
  }[state] ?? ''
}

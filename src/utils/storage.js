/**
 * storage.js
 *
 * Thin wrappers around localStorage for session persistence.
 * All data is stored under the key 'moodmap_sessions'.
 */

const STORAGE_KEY = 'moodmap_sessions'

export function saveSession(summary) {
  try {
    const existing = getSessions()
    existing.push(summary)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
  } catch (err) {
    console.warn('storage.saveSession: could not write to localStorage', err.message)
  }
}

export function getSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function clearSessions() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (err) {
    console.warn('storage.clearSessions: could not clear localStorage', err.message)
  }
}

export function getSessionCount() {
  return getSessions().length
}

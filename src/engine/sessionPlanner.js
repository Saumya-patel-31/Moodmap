/**
 * sessionPlanner.js
 *
 * Pure function that reorders a task queue based on the current MoodState.
 *
 * Rules:
 *   - "zone"     → no reorder, keep going
 *   - "drifting" → no reorder, just a soft nudge
 *   - "stressed" → find the lightest upcoming task and move it to position 1
 *   - "burnout"  → set forceBreak flag, no reorder needed
 *
 * A "light" task has { difficulty: 'easy' } or duration <= 15 minutes.
 *
 * Returns { tasks: Task[], forceBreak: boolean, message: string | null }
 */

export function reorderQueue(tasks, moodState) {
  if (!tasks || tasks.length === 0) {
    return { tasks, forceBreak: false, message: null }
  }

  const { state } = moodState

  if (state === 'zone' || state === 'drifting') {
    return { tasks, forceBreak: false, message: null }
  }

  if (state === 'burnout') {
    return {
      tasks,
      forceBreak: true,
      message: "You're burnt out. Taking a mandatory 10-minute break.",
    }
  }

  if (state === 'stressed') {
    const activeTask = tasks[0]
    const remaining  = tasks.slice(1)

    // Find the "lightest" upcoming task
    const lightIndex = remaining.findIndex(
      (t) => t.difficulty === 'easy' || t.durationMinutes <= 15
    )

    if (lightIndex === -1) {
      // No obviously light task — just keep order but nudge
      return {
        tasks,
        forceBreak: false,
        message: "Stress detected. Consider taking a short break before your next task.",
      }
    }

    // Move the light task to position 1 (right after current active)
    const lightTask   = remaining[lightIndex]
    const newRemaining = [
      lightTask,
      ...remaining.filter((_, i) => i !== lightIndex),
    ]

    const movedTask = { ...lightTask, movedUp: true }

    return {
      tasks: [activeTask, movedTask, ...newRemaining.slice(1)],
      forceBreak: false,
      message: `Stress detected — moved "${lightTask.title}" up to help you reset.`,
    }
  }

  return { tasks, forceBreak: false, message: null }
}

/**
 * Returns the "next break in X minutes" countdown.
 * breakIntervalMinutes is user-configured (default 25 for Pomodoro).
 */
export function getNextBreakTime(sessionStartTime, breakIntervalMinutes = 25) {
  const elapsedMs    = Date.now() - sessionStartTime
  const elapsedMins  = elapsedMs / 60_000
  const nextBreakMin = Math.ceil(elapsedMins / breakIntervalMinutes) * breakIntervalMinutes
  const remaining    = Math.round(nextBreakMin - elapsedMins)
  return Math.max(remaining, 0)
}

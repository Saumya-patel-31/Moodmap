/**
 * useTaskQueue.js
 *
 * Manages the ordered array of study tasks.
 * Calls sessionPlanner.reorderQueue when mood changes.
 *
 * Returns:
 *   tasks              : Task[]
 *   plannerMessage     : string | null — explanation of any reorder
 *   forceBreak         : boolean
 *   addTask(task)
 *   completeTask()     : marks current task done, advances queue
 *   reorderForMood(moodState)
 *   resetQueue(tasks)  : replace entire queue
 */

import { useState, useCallback } from 'react'
import { reorderQueue } from '../engine/sessionPlanner.js'

let _idCounter = 1

export function useTaskQueue(initialTasks = []) {
  const [tasks, setTasks]                 = useState(initialTasks)
  const [plannerMessage, setPlannerMessage] = useState(null)
  const [forceBreak, setForceBreak]       = useState(false)
  const [completedTasks, setCompletedTasks] = useState([])

  const addTask = useCallback((task) => {
    setTasks((prev) => [
      ...prev,
      { id: _idCounter++, movedUp: false, ...task },
    ])
  }, [])

  const completeTask = useCallback(() => {
    setTasks((prev) => {
      if (prev.length === 0) return prev
      const [done, ...rest] = prev
      setCompletedTasks((c) => [...c, { ...done, completedAt: Date.now() }])
      return rest
    })
  }, [])

  const reorderForMood = useCallback((moodState) => {
    setTasks((prev) => {
      const result = reorderQueue(prev, moodState)
      setPlannerMessage(result.message)
      setForceBreak(result.forceBreak)
      // Clear the movedUp flag after 60s so the badge fades
      if (result.message) {
        setTimeout(() => setPlannerMessage(null), 60_000)
      }
      return result.tasks
    })
  }, [])

  const resetQueue = useCallback((newTasks) => {
    setTasks(newTasks.map((t, i) => ({ id: i + 1, movedUp: false, ...t })))
    setPlannerMessage(null)
    setForceBreak(false)
  }, [])

  return {
    tasks,
    completedTasks,
    plannerMessage,
    forceBreak,
    addTask,
    completeTask,
    reorderForMood,
    resetQueue,
  }
}

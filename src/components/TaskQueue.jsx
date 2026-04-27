/**
 * TaskQueue.jsx
 *
 * Renders the ordered list of study tasks with status badges.
 * Highlights auto-swapped tasks with a "moved up" badge.
 *
 * Props:
 *   tasks      : Task[] from useTaskQueue
 *   onComplete : () => void — marks current task done
 */

export default function TaskQueue({ tasks, onComplete }) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 160 }}>
        <p style={{ color: 'var(--text-3)', fontSize: 13 }}>All tasks complete!</p>
      </div>
    )
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontWeight: 500, fontSize: 14 }}>Task queue</span>
        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{tasks.length} remaining</span>
      </div>

      {tasks.map((task, index) => (
        <TaskRow
          key={task.id}
          task={task}
          index={index}
          onComplete={index === 0 ? onComplete : undefined}
        />
      ))}
    </div>
  )
}

function TaskRow({ task, index, onComplete }) {
  function badgeProps() {
    if (index === 0) return { text: 'Active', cls: 'badge-active' }
    if (task.movedUp)  return { text: 'Moved up', cls: 'badge-moved' }
    if (task.difficulty === 'easy' || task.durationMinutes <= 15)
                       return { text: 'Light', cls: 'badge-light' }
    if (index === 1)   return { text: 'Next', cls: 'badge-next' }
    return { text: 'Later', cls: 'badge-later' }
  }

  const { text, cls } = badgeProps()

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 0',
      borderBottom: '0.5px solid var(--border)',
      opacity: index > 3 ? 0.5 : 1,
      transition: 'opacity 0.3s',
    }}>
      <span className={`badge ${cls}`} style={{ minWidth: 60, textAlign: 'center' }}>{text}</span>
      <span style={{
        flex: 1,
        fontSize: 13,
        fontWeight: index === 0 ? 500 : 400,
        color: index === 0 ? 'var(--text)' : 'var(--text-2)',
      }}>
        {task.title}
      </span>
      <span style={{ fontSize: 12, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
        {task.durationMinutes}m
      </span>
      {index === 0 && onComplete && (
        <button onClick={onComplete} style={{ fontSize: 11, padding: '3px 10px', marginLeft: 4 }}>
          Done ✓
        </button>
      )}
    </div>
  )
}

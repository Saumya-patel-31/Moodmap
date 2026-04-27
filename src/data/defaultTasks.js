/**
 * defaultTasks.js
 *
 * Sample task presets used to pre-fill the Setup page during the demo.
 * Each task has:
 *   title          : string
 *   durationMinutes: number
 *   difficulty     : 'easy' | 'medium' | 'hard'
 *   subject        : string (for weekly review grouping)
 */

export const TASK_PRESETS = {
  biochem: [
    { title: 'Cellular respiration — reading',   durationMinutes: 25, difficulty: 'medium', subject: 'Biochem' },
    { title: 'ATP synthesis practice problems',  durationMinutes: 30, difficulty: 'hard',   subject: 'Biochem' },
    { title: 'Flashcard review',                 durationMinutes: 15, difficulty: 'easy',   subject: 'Biochem' },
    { title: 'Krebs cycle notes',                durationMinutes: 40, difficulty: 'hard',   subject: 'Biochem' },
    { title: 'Past paper questions — section B', durationMinutes: 45, difficulty: 'hard',   subject: 'Biochem' },
  ],
  cs: [
    { title: 'Read chapter 7 — sorting algorithms', durationMinutes: 20, difficulty: 'medium', subject: 'CS' },
    { title: 'Implement merge sort',               durationMinutes: 45, difficulty: 'hard',   subject: 'CS' },
    { title: 'Flashcard review — Big-O notation',  durationMinutes: 10, difficulty: 'easy',   subject: 'CS' },
    { title: 'LeetCode easy problems (x3)',        durationMinutes: 30, difficulty: 'medium', subject: 'CS' },
    { title: 'Watch lecture recording',            durationMinutes: 50, difficulty: 'easy',   subject: 'CS' },
  ],
  general: [
    { title: 'Reading / notes',       durationMinutes: 30, difficulty: 'medium', subject: 'General' },
    { title: 'Practice problems',     durationMinutes: 30, difficulty: 'hard',   subject: 'General' },
    { title: 'Flashcard review',      durationMinutes: 15, difficulty: 'easy',   subject: 'General' },
    { title: 'Essay / writing',       durationMinutes: 45, difficulty: 'hard',   subject: 'General' },
    { title: 'Review + summarise',    durationMinutes: 20, difficulty: 'easy',   subject: 'General' },
  ],
}

export const DEFAULT_PRESET_KEY = 'biochem'

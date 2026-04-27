/**
 * ambientTracks.js
 *
 * Definitions for ambient audio tracks.
 * Add your own royalty-free MP3 files to public/audio/ and reference them here.
 *
 * Free audio sources:
 *   https://pixabay.com/music/
 *   https://freesound.org
 */

export const ambientTracks = [
  {
    id:          'lofi',
    label:       'Lo-fi beats',
    description: 'Calm lo-fi hip-hop — good for focused work',
    url:         '/audio/lofi.mp3',
    moodStates:  ['zone', 'drifting'],
  },
  {
    id:          'nature',
    label:       'Nature sounds',
    description: 'Rain and forest ambience — good for stress relief',
    url:         '/audio/nature.mp3',
    moodStates:  ['stressed'],
  },
  {
    id:          'silence',
    label:       'Silence',
    description: 'No audio — used during forced breaks',
    url:         null,
    moodStates:  ['burnout'],
  },
]

export function getTrackById(id) {
  return ambientTracks.find((t) => t.id === id) ?? null
}

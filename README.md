# MoodMap — Emotion-Aware Study Planner
### Bitcamp 2026 · General Track

MoodMap watches for signs of fatigue, stress, and distraction using your webcam and typing rhythm, then dynamically adjusts your study schedule — all processed 100% locally in your browser.

---

## Quick Start

```bash
npm install
npm run dev
```

Then open http://localhost:5173

---

## Getting the face-api.js Model Weights

The ML model files are **not** included in this repo (they're ~6MB total). Download them before running:

```bash
# From project root
npx @vladmandic/face-api download --dir public/face-api-models
```

Or manually download from:
https://github.com/vladmandic/face-api/tree/master/model

You need these four model folders inside `public/face-api-models/`:
- `tiny_face_detector_model`
- `face_landmark_68_model`
- `face_expression_model`
- `face_recognition_model` (optional)

---

## Adding Ambient Audio

Place royalty-free `.mp3` files in `public/audio/`:
- `lofi.mp3` — lo-fi beats
- `nature.mp3` — rain / nature sounds
- `silence.mp3` — (optional, just a short silent file)

Free sources: pixabay.com/music, freesound.org

---

## Project Structure

```
moodmap/
├── public/
│   ├── face-api-models/     ← ML weights (download separately)
│   └── audio/               ← ambient MP3s (add your own)
└── src/
    ├── engine/              ← Core detection + scoring logic
    │   ├── faceTracker.js
    │   ├── keystrokeTracker.js
    │   ├── moodEngine.js
    │   ├── sessionPlanner.js
    │   └── serialBridge.js  ← Optional Arduino hardware bridge
    ├── hooks/               ← React state bridges
    ├── pages/               ← Setup, Dashboard, WeeklyReview
    ├── components/          ← UI components
    ├── utils/               ← Pure helpers
    └── data/                ← Static config/sample data
```

---

## Hardware Stretch Goal (Arduino)

Connect an Arduino with ambient light + CO2 sensors. The app reads it via
Web Serial API (`serialBridge.js`). Upload `arduino/moodmap_sensor.ino` to
your board, then click "Connect Hardware" in the Setup page.

Expected serial output format: `LUX,CO2,HUMIDITY\n`  
Example: `320,820,55\n`

---

## Privacy

- No video or biometric data ever leaves the browser
- All processing runs via face-api.js in-browser WASM
- Session history is stored only in localStorage

---

## Team

Built at Bitcamp 2026 · University of Maryland

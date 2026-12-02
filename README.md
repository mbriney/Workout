# Morning Rotation

A phone web app that suggests a varied morning workout 4–5 days a week, built around the Matrix cardio and strength equipment at Planet Fitness.

**Live:** https://mbriney.github.io/Workout/ — on iPhone, open in Safari, tap Share → Add to Home Screen.

## What it does
- **Today:** picks the next workout from a weekly rhythm (cardio + strength → strength → intervals → strength → endurance → recovery), avoiding the one you did most recently and alternating upper/lower strength days. Tap a focus chip or **Another** to change it.
- **Player:** big countdown for each machine segment (incline, speed, rower level, stroke rate), with beeps between segments; set checklists with a rest timer and remembered weights for strength blocks. Keeps the screen awake.
- **Apple Watch cues:** each block names the Watch workout type to start (Indoor Walk, Rower, Traditional Strength Training…), and tells you when to switch.
- **History:** weekly count against your 4- or 5-day goal, 8-week chart, log with how each session felt.
- **Settings:** turn off any equipment your club doesn't have.

Data stays in the phone's browser (localStorage). Works offline once loaded.

## Editing workouts
All workouts live in `data.js`. Timed blocks are lists of `[seconds, label, cue]`; strength blocks list exercises with sets and reps.

Personal project — not affiliated with Planet Fitness or Matrix Fitness.

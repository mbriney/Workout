# Morning Rotation

A phone web app that suggests a varied morning workout 4–5 days a week on the Matrix cardio and strength equipment at Planet Fitness, plus an optional bonus session for later at home (mat, bodyweight, or 5/10/20 lb dumbbells).

**Live:** https://workout.mattbriney.com — on iPhone, open in Safari, tap Share → Add to Home Screen.

## What it does
- **Today:** picks the next workout from a weekly rhythm (cardio + strength → strength → intervals → strength → endurance → recovery), avoiding the one you did most recently and alternating upper/lower strength days. Tap a focus chip or **Another** to change it.
- **Bonus at home:** a short mat, bodyweight or dumbbell session picked to complement the morning (legs after an upper-body gym day, stretching after intervals). Logged separately from the gym goal.
- **Player:** big countdown for each machine segment (incline, speed, rower level, stroke rate), with beeps between segments; set checklists with a rest timer and remembered weights for strength blocks. Keeps the screen awake.
- **Apple Watch cues:** each block names the Watch workout type to start (Indoor Walk, Rower, Traditional Strength Training…), and tells you when to switch.
- **Plays nice with your podcast:** demo videos are always silent and can't be unmuted in the app; timer beeps use the "ambient" audio mode so they mix with whatever you're listening to (or stay off and flash the screen on phones that can't mix).
- **History:** weekly count against your 4- or 5-day goal, 8-week chart, log with how each session felt.
- **How-to guide:** tap any machine or exercise name (play icon) for a demo video that opens muted at the right spot, plus setup steps, form tips and mistakes to avoid. The full guide is under Workouts; the **?** button explains the app and terms like effort x/10, strokes/min and supersets.
- **Settings:** turn off any equipment your club doesn't have.

Data stays in the phone's browser (localStorage). Works offline once loaded.

## Editing workouts
All workouts live in `data.js`; how-to content and video links live in `guide.js`. Timed blocks are lists of `[seconds, label, cue]`; strength blocks list exercises with sets and reps.

Personal project — not affiliated with Planet Fitness or Matrix Fitness.

## Video credits
Demo videos are embedded from YouTube: Planet Fitness (official), KevTheTrainer (filmed at Planet Fitness), Matrix Fitness, MedBridge, Children's Hospital Colorado, and other trainers credited in each guide card.

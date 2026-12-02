// Workout library. Built around the Matrix equipment found at most Planet Fitness clubs.
// Block types:
//   timed: segments = [[seconds, label, cue], ...]
//   sets:  items = [{ n: name, s: sets, r: reps, note }], rest = seconds between sets
// watch = the Apple Watch workout type to start for that block.
// eq = equipment tags; a workout is hidden if any tag is switched off in Settings.
// GYM workouts use only Planet Fitness equipment. HOME bonus workouts (HOME_WORKOUTS below) use a mat,
// bodyweight, or the 5 / 10 / 20 lb dumbbells; `w` on an item says which weight to grab.

const M = (min) => min * 60;

const EQUIPMENT = [
  ['treadmill', 'Treadmill'],
  ['rower', 'Rower'],
  ['climbmill', 'ClimbMill / stair climber'],
  ['ascent', 'Ascent Trainer / elliptical'],
  ['bike', 'Upright or recumbent bike'],
  ['machines', 'Matrix strength machines'],
  ['smith', 'Smith machine'],
  ['cables', 'Cable station'],
  ['circuit', '30-Minute Express Circuit'],
];

const FOCUS = {
  mixed: 'Cardio + strength',
  strength: 'Strength',
  hiit: 'Intervals',
  cardio: 'Endurance',
  recovery: 'Recovery',
};

// Weekly rhythm: the Nth session of the week aims at this focus.
const WEEK_PLAN = ['mixed', 'strength', 'hiit', 'strength', 'cardio', 'recovery', 'mixed'];

const WORKOUTS = [
  {
    id: 'climb-row', name: 'Climb & Row', focus: 'mixed', home: true,
    blurb: 'Your standard: steep walk, then a rower ladder, with a short core finisher on the machines.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(3), 'Warm up', '10% incline · 3.0 mph'],
        [M(12), 'Climb', '15% incline · 3.2–3.5 mph · hands off the rails'],
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(5), 'Level 4', '22–24 strokes/min · legs, then body, then arms'],
        [M(5), 'Level 5', '24–26 strokes/min'],
        [M(5), 'Level 6', '24–26 strokes/min · strong push, slow return'],
      ]},
      { type: 'sets', machine: 'Core machines', eq: 'machines', watch: 'Core Training', rest: 45, items: [
        { n: 'Ab crunch machine', s: 2, r: 15 },
        { n: 'Back extension', s: 2, r: 12 },
      ]},
    ],
  },
  {
    id: 'hill-repeats', name: 'Hill Repeats', focus: 'hiit',
    blurb: 'Six hard climbs with walking recoveries, then a cable finisher for your upper back.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(4), 'Warm up', '5% incline · 3.2 mph'],
        ...Array.from({ length: 6 }, (_, i) => [
          [120, `Climb ${i + 1} of 6`, '15% incline · 3.6–3.8 mph · hard (8/10)'],
          [90, 'Recover', '4% incline · 3.0 mph'],
        ]).flat(),
        [M(3), 'Cool down', '2% incline · 2.8 mph'],
      ]},
      { type: 'sets', machine: 'Cable station', eq: 'cables', watch: 'Functional Strength Training', rest: 45, items: [
        { n: 'Cable face pull', s: 3, r: 15, note: 'Rope at eye level, pull to forehead' },
        { n: 'Pallof press', s: 2, r: '10 / side', note: 'Resist the twist' },
      ]},
    ],
  },
  {
    id: 'row-pyramid', name: 'Rower Pyramid', focus: 'hiit',
    blurb: '1-2-3-2-1 minute pushes on the rower, then a steady incline walk.',
    blocks: [
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(5), 'Warm up', 'Level 4 · 22 strokes/min'],
        ...[1, 2, 3, 2, 1].map((m) => [
          [M(m), `Push ${m} min`, 'Level 6 · 28–30 strokes/min · hard'],
          [M(m), 'Recover', 'Level 4 · easy · 20 strokes/min'],
        ]).flat(),
        [M(2), 'Cool down', 'Level 3 · easy'],
      ]},
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(10), 'Steady climb', '12% incline · 3.2 mph'],
      ]},
    ],
  },
  {
    id: 'upper-strength', name: 'Upper Body Strength', focus: 'strength', part: 'upper',
    blurb: 'Matrix machine circuit for chest, back, shoulders and arms, bookended by cardio.',
    blocks: [
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(6), 'Warm up', 'Level 4 · 22 strokes/min'],
      ]},
      { type: 'sets', machine: 'Matrix machines', eq: 'machines', watch: 'Traditional Strength Training', rest: 75, items: [
        { n: 'Chest press', s: 3, r: 10 },
        { n: 'Lat pulldown', s: 3, r: 10 },
        { n: 'Shoulder press', s: 3, r: 10 },
        { n: 'Seated row', s: 3, r: 12 },
        { n: 'Triceps press', s: 2, r: 12 },
        { n: 'Biceps curl', s: 2, r: 12 },
      ]},
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(10), 'Finisher climb', '12% incline · 3.2 mph'],
      ]},
    ],
  },
  {
    id: 'lower-strength', name: 'Lower Body Strength', focus: 'strength', part: 'lower',
    blurb: 'Legs, hips and lower back — the work that keeps hiking easy.',
    blocks: [
      { type: 'timed', machine: 'Upright bike', eq: 'bike', watch: 'Indoor Cycle', segments: [
        [M(6), 'Warm up', '85–90 rpm · easy (4/10)'],
      ]},
      { type: 'sets', machine: 'Matrix machines + Smith', eq: 'machines', watch: 'Traditional Strength Training', rest: 75, items: [
        { n: 'Leg press', s: 3, r: 10 },
        { n: 'Smith squat', s: 3, r: 10, note: 'Start light — just the bar is fine' },
        { n: 'Smith Romanian deadlift', s: 3, r: 10, note: 'Hinge at the hips, flat back' },
        { n: 'Seated leg curl', s: 3, r: 12 },
        { n: 'Leg extension', s: 2, r: 12 },
        { n: 'Hip abductor', s: 2, r: 15 },
        { n: 'Back extension', s: 2, r: 12 },
      ]},
      { type: 'timed', machine: 'ClimbMill', eq: 'climbmill', watch: 'Stair Stepper', segments: [
        [M(6), 'Easy flush', 'Steady pace · 5/10'],
      ]},
    ],
  },
  {
    id: 'express-climb', name: 'Express Circuit + Climb', focus: 'mixed',
    blurb: 'The club’s timed 30-minute circuit — follow the lights — then a short steep walk.',
    blocks: [
      { type: 'timed', machine: '30-Minute Express Circuit', eq: 'circuit', watch: 'Functional Strength Training', segments: [
        [M(30), 'Circuit', 'Move station to station on the light · machine, then step pad'],
      ]},
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(10), 'Climb', '15% incline · 3.2 mph'],
      ]},
    ],
  },
  {
    id: 'stair-circuit', name: 'Stair Ladder + Machine Circuit', focus: 'mixed', part: 'full',
    blurb: 'ClimbMill intervals, then a quick full-body lap of the strength machines.',
    blocks: [
      { type: 'timed', machine: 'ClimbMill', eq: 'climbmill', watch: 'Stair Stepper', segments: [
        [M(3), 'Warm up', 'Easy pace · 4/10'],
        ...Array.from({ length: 4 }, (_, i) => [
          [M(2), `Push ${i + 1} of 4`, 'Faster pace · 7–8/10 · light touch on rails'],
          [M(1), 'Steady', 'Back to 5/10'],
        ]).flat(),
      ]},
      { type: 'sets', machine: 'Matrix machines', eq: 'machines', watch: 'Functional Strength Training', rest: 45, items: [
        { n: 'Leg press', s: 2, r: 12 },
        { n: 'Chest press', s: 2, r: 12 },
        { n: 'Seated row', s: 2, r: 12 },
        { n: 'Shoulder press', s: 2, r: 12 },
        { n: 'Ab crunch machine', s: 2, r: 15 },
      ]},
    ],
  },
  {
    id: 'triathlon', name: 'Cardio Triathlon', focus: 'cardio',
    blurb: 'Four machines, no breaks. Same heart rate, different muscles.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(10), 'Climb', '12–15% incline · 3.2 mph'],
      ]},
      { type: 'timed', machine: 'Upright bike', eq: 'bike', watch: 'Indoor Cycle', segments: [
        [M(10), 'Spin', '90 rpm · moderate (6/10)'],
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(10), 'Row', 'Level 5 · 24–26 strokes/min'],
      ]},
      { type: 'timed', machine: 'ClimbMill', eq: 'climbmill', watch: 'Stair Stepper', segments: [
        [M(5), 'Stairs', 'Steady · 6/10'],
      ]},
    ],
  },
  {
    id: 'smith-strength', name: 'Smith Machine Strength', focus: 'strength', part: 'full',
    blurb: 'Heavier compound lifts with the guide rails doing the balancing.',
    blocks: [
      { type: 'timed', machine: 'Ascent Trainer', eq: 'ascent', watch: 'Elliptical', segments: [
        [M(6), 'Warm up', 'Easy · 4/10'],
      ]},
      { type: 'sets', machine: 'Smith machine + cables', eq: 'smith', watch: 'Traditional Strength Training', rest: 90, items: [
        { n: 'Smith squat', s: 3, r: 8 },
        { n: 'Smith incline press', s: 3, r: 8 },
        { n: 'Lat pulldown', s: 3, r: 10 },
        { n: 'Smith Romanian deadlift', s: 3, r: 8 },
        { n: 'Cable face pull', s: 2, r: 15 },
        { n: 'Ab crunch machine', s: 2, r: 15 },
      ]},
    ],
  },
  {
    id: 'zone2', name: 'Zone 2 Steady', focus: 'cardio',
    blurb: 'Conversational pace the whole way. Builds the engine without wearing you down.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(20), 'Steady climb', '10–12% incline · 3.0–3.2 mph · you could talk in full sentences'],
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(15), 'Steady row', 'Level 4–5 · 22 strokes/min · easy breathing'],
      ]},
    ],
  },
  {
    id: 'bike-core', name: 'Bike Sprints + Core', focus: 'hiit',
    blurb: 'Eight short sprints on the bike, then core on the machines.',
    blocks: [
      { type: 'timed', machine: 'Upright bike', eq: 'bike', watch: 'Indoor Cycle', segments: [
        [M(4), 'Warm up', '85 rpm · easy'],
        ...Array.from({ length: 8 }, (_, i) => [
          [30, `Sprint ${i + 1} of 8`, 'Raise resistance · 100+ rpm · 9/10'],
          [90, 'Spin easy', '80 rpm · 3/10'],
        ]).flat(),
        [M(2), 'Cool down', 'Easy spin'],
      ]},
      { type: 'sets', machine: 'Core machines + cable', eq: 'machines', watch: 'Core Training', rest: 30, items: [
        { n: 'Ab crunch machine', s: 3, r: 12 },
        { n: 'Pallof press (cable)', s: 2, r: '10 / side' },
        { n: 'Back extension', s: 2, r: 12 },
      ]},
    ],
  },
  {
    id: 'push-pull', name: 'Push-Pull Supersets', focus: 'strength', part: 'upper',
    blurb: 'Pair a push with a pull and rest only after the pair. Efficient upper-body day.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(8), 'Warm up', '8% incline · 3.2 mph'],
      ]},
      { type: 'sets', machine: 'Matrix machines + cables', eq: 'machines', watch: 'Traditional Strength Training', rest: 75, items: [
        { n: 'A1 · Chest press', s: 3, r: 10 },
        { n: 'A2 · Seated row', s: 3, r: 12, note: 'Rest after A2' },
        { n: 'B1 · Shoulder press (machine)', s: 3, r: 10 },
        { n: 'B2 · Lat pulldown', s: 3, r: 10, note: 'Rest after B2' },
        { n: 'C1 · Cable triceps pushdown', s: 2, r: 12 },
        { n: 'C2 · Biceps curl', s: 2, r: 12 },
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(8), 'Steady row', 'Level 5 · 24 strokes/min'],
      ]},
    ],
  },
  {
    id: 'recovery', name: 'Easy Recovery', focus: 'recovery',
    blurb: 'Gentle cardio to loosen up the day after a hard session. Pair it with the stretch session at home.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(20), 'Easy walk', '6–8% incline · 3.0 mph · easy (3/10)'],
      ]},
      { type: 'timed', machine: 'Upright bike', eq: 'bike', watch: 'Indoor Cycle', segments: [
        [M(10), 'Easy spin', '80 rpm · light resistance · 3/10'],
      ]},
    ],
  },
  {
    id: 'ascent-row', name: 'Ascent & Row Tempo', focus: 'cardio',
    blurb: 'Low-impact tempo work: Ascent Trainer, then rower surges.',
    blocks: [
      { type: 'timed', machine: 'Ascent Trainer', eq: 'ascent', watch: 'Elliptical', segments: [
        [M(3), 'Warm up', 'Easy · 4/10'],
        ...Array.from({ length: 3 }, (_, i) => [
          [M(3), `Tempo ${i + 1} of 3`, 'Raise incline and resistance · 7/10'],
          [M(1), 'Easy', '4/10'],
        ]).flat(),
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        ...Array.from({ length: 5 }, (_, i) => [
          [M(2), `Surge ${i + 1} of 5`, 'Level 6 · 26–28 strokes/min'],
          [M(1), 'Easy', 'Level 4 · 20 strokes/min'],
        ]).flat(),
      ]},
    ],
  },
];

// ---------------- HOME BONUS (mat + 5 / 10 / 20 lb dumbbells) ----------------
const HOME_FOCUS = {
  core: 'Core',
  upper: 'Arms & shoulders',
  lower: 'Legs & glutes',
  full: 'Full body',
  mobility: 'Stretch & mobility',
};

// What to suggest at home after each kind of gym morning.
const HOME_PAIR = { mixed: 'core', hiit: 'mobility', cardio: 'full', recovery: 'mobility', upper: 'lower', lower: 'upper', full: 'mobility', none: 'full' };

const HOME_WORKOUTS = [
  {
    id: 'h-core', name: 'Core 12', focus: 'core',
    blurb: 'Five mat moves for a strong middle and a happier lower back. Just a mat.',
    blocks: [
      { type: 'sets', machine: 'Mat', watch: 'Core Training', rest: 30, items: [
        { n: 'Dead bug', s: 3, r: '8 / side' },
        { n: 'Plank', s: 3, r: '30 sec' },
        { n: 'Side plank', s: 2, r: '20 sec / side' },
        { n: 'Bird dog', s: 2, r: '8 / side' },
        { n: 'Glute bridge', s: 2, r: 12 },
      ]},
    ],
  },
  {
    id: 'h-upper', name: 'Arms & Shoulders', focus: 'upper',
    blurb: 'Light dumbbells, good form. Shoulders love the 5s more than you’d think.',
    blocks: [
      { type: 'sets', machine: 'Dumbbells', watch: 'Traditional Strength Training', rest: 45, items: [
        { n: 'Dumbbell shoulder press', s: 3, r: 10, w: '10 lb each' },
        { n: 'Lateral raise', s: 3, r: 12, w: '5 lb each' },
        { n: 'Reverse fly', s: 3, r: 12, w: '5 lb each' },
        { n: 'Dumbbell curl', s: 3, r: 10, w: '10 lb each' },
        { n: 'Overhead triceps extension', s: 3, r: 10, w: 'one 20 lb' },
        { n: 'Incline push-up (counter)', s: 2, r: 10, note: 'Hands on a sturdy counter or couch arm' },
      ]},
    ],
  },
  {
    id: 'h-lower', name: 'Legs & Glutes', focus: 'lower',
    blurb: 'The hiking muscles. The 20s do the heavy lifting here.',
    blocks: [
      { type: 'sets', machine: 'Dumbbells', watch: 'Traditional Strength Training', rest: 45, items: [
        { n: 'Goblet squat', s: 3, r: 12, w: 'one 20 lb' },
        { n: 'Dumbbell Romanian deadlift', s: 3, r: 10, w: '20 lb each' },
        { n: 'Reverse lunge', s: 3, r: '8 / side', w: '10 lb each' },
        { n: 'Glute bridge', s: 3, r: 12, w: 'one 20 lb on hips' },
        { n: 'Calf raise', s: 2, r: 15, w: '20 lb each' },
        { n: 'Wall sit', s: 2, r: '30 sec' },
      ]},
    ],
  },
  {
    id: 'h-full', name: 'Full-Body Dumbbells', focus: 'full',
    blurb: 'One move per body part, three rounds. Good on a cardio-only gym day.',
    blocks: [
      { type: 'sets', machine: 'Dumbbells', watch: 'Functional Strength Training', rest: 45, items: [
        { n: 'Goblet squat', s: 3, r: 10, w: 'one 20 lb' },
        { n: 'One-arm dumbbell row', s: 3, r: '10 / side', w: 'one 20 lb', note: 'Hand and knee on a bench, chair seat or couch' },
        { n: 'Floor press', s: 3, r: 10, w: '20 lb each' },
        { n: 'Dumbbell Romanian deadlift', s: 3, r: 10, w: '20 lb each' },
        { n: 'Dumbbell shoulder press', s: 2, r: 10, w: '10 lb each' },
        { n: 'Plank', s: 2, r: '30 sec' },
      ]},
    ],
  },
  {
    id: 'h-posture', name: 'Desk-Day Posture Fix', focus: 'upper',
    blurb: 'Upper back and core work to undo a day of laptop hunching. Light and quick.',
    blocks: [
      { type: 'sets', machine: 'Mat + light dumbbells', watch: 'Functional Strength Training', rest: 30, items: [
        { n: 'Reverse fly', s: 3, r: 12, w: '5 lb each' },
        { n: 'One-arm dumbbell row', s: 2, r: '10 / side', w: 'one 20 lb' },
        { n: 'Bird dog', s: 2, r: '8 / side' },
        { n: 'Dead bug', s: 2, r: '8 / side' },
        { n: 'Thoracic opener', s: 2, r: '6 / side' },
      ]},
    ],
  },
  {
    id: 'h-bw-legs', name: 'No-Weights Legs', focus: 'lower',
    blurb: 'Squats, lunges, stairs and a wall. Nothing to pick up.',
    blocks: [
      { type: 'sets', machine: 'Bodyweight', watch: 'Functional Strength Training', rest: 30, items: [
        { n: 'Bodyweight squat', s: 3, r: 15 },
        { n: 'Reverse lunge', s: 3, r: '10 / side', note: 'No weights — hands on hips' },
        { n: 'Step-up (stairs)', s: 3, r: '10 / side', note: 'Bottom stair, hold the rail' },
        { n: 'Glute bridge', s: 3, r: 15 },
        { n: 'Wall sit', s: 2, r: '45 sec' },
        { n: 'Calf raise', s: 2, r: 20, note: 'On a stair edge, holding the rail' },
      ]},
    ],
  },
  {
    id: 'h-bw-full', name: 'No-Weights Full Body', focus: 'full',
    blurb: 'A full-body circuit with just a mat and a kitchen counter.',
    blocks: [
      { type: 'sets', machine: 'Bodyweight', watch: 'Functional Strength Training', rest: 30, items: [
        { n: 'Bodyweight squat', s: 3, r: 15 },
        { n: 'Incline push-up (counter)', s: 3, r: 12 },
        { n: 'Reverse lunge', s: 2, r: '10 / side', note: 'No weights — hands on hips' },
        { n: 'Bird dog', s: 2, r: '8 / side' },
        { n: 'Glute bridge', s: 3, r: 15 },
        { n: 'Plank', s: 2, r: '40 sec' },
      ]},
    ],
  },
  {
    id: 'h-stretch', name: 'Evening Stretch', focus: 'mobility',
    blurb: 'A guided wind-down on the mat. Great after intervals or before bed.',
    blocks: [
      { type: 'timed', machine: 'Mat', watch: 'Flexibility', segments: [
        [90, 'Cat-cow', 'Slow, follow your breath'],
        [90, 'Hip flexor stretch', '45 sec each side · squeeze the back glute'],
        [90, 'Hamstring stretch', 'Lying, strap or towel · 45 sec each leg'],
        [90, 'Thoracic opener', 'Side-lying book openers · 45 sec each side'],
        [60, 'Calf stretch', 'Against the wall · 30 sec each'],
        [90, 'Figure-4 glute stretch', '45 sec each side'],
        [60, 'Child’s pose', 'Long, slow breaths'],
      ]},
    ],
  },
];
HOME_WORKOUTS.forEach((w) => { w.home = true; w.weights = [...new Set(w.blocks.flatMap((b) => (b.items || []).map((i) => (i.w || '').match(/\d+/)).filter(Boolean).map((m) => +m[0])))].sort((a, b) => a - b); });

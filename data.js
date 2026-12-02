// Workout library. Built around the Matrix equipment found at most Planet Fitness clubs.
// Block types:
//   timed: segments = [[seconds, label, cue], ...]
//   sets:  items = [{ n: name, s: sets, r: reps, note }], rest = seconds between sets
// watch = the Apple Watch workout type to start for that block.
// eq = equipment tags; a workout is hidden if any tag is switched off in Settings.

const M = (min) => min * 60;

const EQUIPMENT = [
  ['treadmill', 'Treadmill'],
  ['rower', 'Rower'],
  ['climbmill', 'ClimbMill / stair climber'],
  ['ascent', 'Ascent Trainer / elliptical'],
  ['bike', 'Upright or recumbent bike'],
  ['machines', 'Matrix strength machines'],
  ['dumbbells', 'Dumbbells and benches'],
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
    blurb: 'Your standard: steep walk, then a rower ladder, with a short core finisher.',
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
      { type: 'sets', machine: 'Mat area', eq: null, watch: 'Core Training', rest: 30, items: [
        { n: 'Plank', s: 3, r: '30 sec' },
        { n: 'Dead bug', s: 3, r: '8 / side' },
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
      { type: 'sets', machine: 'Machines + dumbbells', eq: 'machines', watch: 'Traditional Strength Training', rest: 75, items: [
        { n: 'Leg press', s: 3, r: 10 },
        { n: 'Goblet squat', s: 3, r: 10, note: 'One dumbbell at your chest' },
        { n: 'Dumbbell Romanian deadlift', s: 3, r: 10, note: 'Hinge at the hips, flat back' },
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
    id: 'stair-dumbbell', name: 'Stair Ladder + Dumbbells', focus: 'mixed', part: 'full',
    blurb: 'ClimbMill intervals, then three rounds of a full-body dumbbell circuit.',
    blocks: [
      { type: 'timed', machine: 'ClimbMill', eq: 'climbmill', watch: 'Stair Stepper', segments: [
        [M(3), 'Warm up', 'Easy pace · 4/10'],
        ...Array.from({ length: 4 }, (_, i) => [
          [M(2), `Push ${i + 1} of 4`, 'Faster pace · 7–8/10 · light touch on rails'],
          [M(1), 'Steady', 'Back to 5/10'],
        ]).flat(),
      ]},
      { type: 'sets', machine: 'Dumbbell area', eq: 'dumbbells', watch: 'Functional Strength Training', rest: 60, items: [
        { n: 'Goblet squat', s: 3, r: 10 },
        { n: 'One-arm dumbbell row', s: 3, r: '10 / side' },
        { n: 'Incline push-up (on bench)', s: 3, r: 10 },
        { n: 'Dumbbell Romanian deadlift', s: 3, r: 10 },
        { n: 'Farmer carry', s: 3, r: '40 sec' },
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
    blurb: 'Eight short sprints on the bike, then a core block.',
    blocks: [
      { type: 'timed', machine: 'Upright bike', eq: 'bike', watch: 'Indoor Cycle', segments: [
        [M(4), 'Warm up', '85 rpm · easy'],
        ...Array.from({ length: 8 }, (_, i) => [
          [30, `Sprint ${i + 1} of 8`, 'Raise resistance · 100+ rpm · 9/10'],
          [90, 'Spin easy', '80 rpm · 3/10'],
        ]).flat(),
        [M(2), 'Cool down', 'Easy spin'],
      ]},
      { type: 'sets', machine: 'Core', eq: null, watch: 'Core Training', rest: 30, items: [
        { n: 'Ab crunch machine', s: 3, r: 12 },
        { n: 'Pallof press (cable)', s: 2, r: '10 / side' },
        { n: 'Side plank', s: 2, r: '20 sec / side' },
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
      { type: 'sets', machine: 'Dumbbells + machines', eq: 'dumbbells', watch: 'Traditional Strength Training', rest: 75, items: [
        { n: 'A1 · Dumbbell bench press', s: 3, r: 10 },
        { n: 'A2 · Seated row', s: 3, r: 12, note: 'Rest after A2' },
        { n: 'B1 · Shoulder press (machine)', s: 3, r: 10 },
        { n: 'B2 · Lat pulldown', s: 3, r: 10, note: 'Rest after B2' },
        { n: 'C1 · Cable triceps pushdown', s: 2, r: 12 },
        { n: 'C2 · Dumbbell curl', s: 2, r: 12 },
      ]},
      { type: 'timed', machine: 'Rower', eq: 'rower', watch: 'Rower', segments: [
        [M(8), 'Steady row', 'Level 5 · 24 strokes/min'],
      ]},
    ],
  },
  {
    id: 'recovery', name: 'Recovery & Mobility', focus: 'recovery',
    blurb: 'An easy incline walk and a guided stretch. For the day after a hard session.',
    blocks: [
      { type: 'timed', machine: 'Treadmill', eq: 'treadmill', watch: 'Indoor Walk', segments: [
        [M(20), 'Easy walk', '6–8% incline · 3.0 mph · easy (3/10)'],
      ]},
      { type: 'timed', machine: 'Stretch area', eq: null, watch: 'Flexibility', segments: [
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

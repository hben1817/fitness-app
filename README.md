# Rep Quest

A calisthenics training web app. Log your reps and sets, earn XP, level up each muscle group, and follow a fixed skill path from wrist prep to walking on your hands.

## Rep tracker

- **Six muscle groups:** shoulders, chest, back, arms, core and legs, each with its own bodyweight exercises (`js/exercises.js`).
- **Fast logging:** pick an exercise, set the reps with + and − or the +5 and +10 chips, tap Add set. Holds (plank, hollow hold, wall sit) have a timer.
- **XP:** 1 XP per rep, or 1 XP per 2 seconds of a hold, times the exercise multiplier (x1 to x3). +50 XP for a new personal best. Streak bonus of +10% from 3 days in a row and +20% from 7 days.
- **Levels:** an overall level plus a level for each muscle group.
- **Daily quest:** 3 sets of the group you trained least in the last 7 days, worth +50 XP.
- **Badges:** first set, 100 and 1,000 reps, first record, 7 and 30 day streaks, a group at level 5, all groups in a week, first quest, 30 second handstand.
- **Progress:** XP per day for the week, sets per muscle group, badges.
- **Animated demos:** every exercise has its own looping anatomy figure (drawn in code, no third-party images), with the working muscles in red. Small on the muscle group screen, large on the log screen.
- **Your own videos:** on any exercise, "Use my own video" replaces the animation with a video or GIF you pick (up to 100 MB). Clips are stored on that device only (IndexedDB), never uploaded and not in the backup file. "Back to the animation" removes it.
- Handstand path sessions also earn XP, counted toward Shoulders.

## Workouts

- Saved routines in `js/routines.js`. The first one is a 6-exercise dumbbell full body routine: lateral lunge to overhead press, Romanian deadlift, side lunge gorilla row, incline dumbbell press, dumbbell pullover, kneeling core halo. 3 sets each, 2 minutes rest.
- Log kg and reps for every set and tick it off. The weights and reps from last time are filled in for you.
- A rest timer starts after each set (+30 s and Skip buttons).
- XP per set: 2 per rep (both sides count) plus 1 per 10 kg lifted, a +50 bonus for a new record per exercise, and +50 for finishing a workout of 6 or more sets. Sets count toward the muscle group levels.
- **Workout music:** upbeat 128 BPM music made live in the browser (drums, bass and synths generated with the Web Audio API, no audio files, no licence). It starts when you tap Start workout, with an on/off button and volume slider, and stops when you finish.
- History keeps every finished workout with each set, the time taken and the total kg lifted.

## Handstand skill path

- **8 levels** with clear pass marks: wrist prep, hollow body, pike push-ups, wall L-hold, chest-to-wall handstand, kick-up and first freestanding hold, 30 second freestanding handstand, handstand walk.
- **Locking:** a level unlocks only after the previous level is passed.
- **Training screen:** warm-up checklist, hold timer with a beep at the target, rep counter, notes.
- **Animated diagrams** for every level, plus a slot to pick a demo YouTube video per level.
- **History:** streak, last 4 weeks calendar, all sessions.
- **Daily reminder:** a time inside your training window, repeating every few hours until you log a session. Also exports a daily calendar event for reminders that work when the app is closed.
- **Installable** as an app (PWA) and works offline.
- **Backup:** download and restore your progress as a file.

Progress is saved in the browser for now. Online saving with Supabase is the next step.

## Run it locally

It is a static site with no build step:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish with GitHub Pages

1. In the repo, go to **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **main** and folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://hben1817.github.io/fitness-app/`.

## Project layout

```
index.html            App shell
css/styles.css        Styles (dark and light)
js/exercises.js       Muscle groups and exercises with XP multipliers
js/xp.js              XP, levels, daily quest and badges
js/tracker.js         Tracker screens: home, muscle group, log a set, progress
js/ui.js              Shared helpers and the celebration card
js/anatomy.js         Anatomy figure: muscles, bones, inverse kinematics, animation
js/exanim.js          Keyframes for each exercise animation
js/routines.js        Saved workout routines
js/workouts.js        Workout screens: routines, active workout, rest timer, history
js/media.js           Your own demo clips, stored on the device, and the full screen viewer
js/music.js           Generated workout music
js/levels.js          The handstand path: levels, pass marks, how-to, cues
js/store.js           Saving and progress rules (localStorage now, Supabase later)
js/figure.js          Animated stick-figure diagrams
js/reminders.js       Daily reminders and calendar export
js/app.js             Screens and navigation
sw.js                 Offline support and notifications
```

## Changing the path

Edit `js/levels.js`. Each level has a `pass` rule:

- `{ type: "hold", sets: 3, target: 30 }` means 3 holds of at least 30 seconds in one session
- `{ type: "reps", sets: 3, target: 10 }` means 3 sets of at least 10 reps in one session
- `{ type: "sessions", target: 5 }` means 5 logged sessions

## Safety

This app gives general training guidance, not medical advice. Warm up, progress slowly, and stop on sharp or joint pain.

// Saved workout routines. Each exercise has its plan (sets, reps, rest)
// and the muscle group its sets count toward for XP and levels.
// sides: 2 means the reps are done on each side.

export const ROUTINES = [
  {
    id: "db-full-body",
    name: "Dumbbell full body",
    about: "6 exercises with dumbbells and a bench. 3 sets each, 2 minutes rest.",
    exercises: [
      { id: "lat-lunge-press", name: "Lateral lunge to overhead press", sets: 3, reps: [8, 8], sides: 2, rest: 120, group: "legs", muscles: "Quads, glutes, adductors, shoulders" },
      { id: "rdl", name: "Romanian deadlift", sets: 3, reps: [8, 10], sides: 1, rest: 120, group: "legs", muscles: "Hamstrings, glutes, lower back, grip" },
      { id: "gorilla-row", name: "Side lunge gorilla row", sets: 3, reps: [8, 8], sides: 2, rest: 120, group: "back", muscles: "Lats, upper back, legs" },
      { id: "incline-db-press", name: "Incline dumbbell press", sets: 3, reps: [8, 10], sides: 1, rest: 120, group: "chest", muscles: "Upper chest, shoulders, triceps" },
      { id: "db-pullover", name: "Dumbbell pullover", sets: 3, reps: [10, 12], sides: 1, rest: 120, group: "back", muscles: "Lats, chest, core" },
      { id: "core-halo", name: "Kneeling dumbbell core halo", sets: 3, reps: [10, 10], sides: 2, rest: 120, group: "core", muscles: "Core, shoulders" },
    ],
  },
];

export const routineById = (id) => ROUTINES.find((r) => r.id === id);

export function repsText(ex) {
  const [lo, hi] = ex.reps;
  return `${lo === hi ? lo : `${lo} to ${hi}`}${ex.sides === 2 ? " per side" : ""}`;
}

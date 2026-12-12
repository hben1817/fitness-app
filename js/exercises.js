// Muscle groups and their bodyweight exercises.
// type: "reps" counts reps, "hold" counts seconds.
// mult: XP multiplier. Harder moves earn more XP per rep or second.

export const GROUPS = [
  {
    id: "shoulders",
    name: "Shoulders",
    about: "Front, side and rear delts",
    exercises: [
      { id: "pike-pushup", name: "Pike push-ups", type: "reps", mult: 2 },
      { id: "wall-walk", name: "Wall walks", type: "reps", mult: 3 },
      { id: "chest-wall-hold", name: "Chest-to-wall hold", type: "hold", mult: 3 },
      { id: "shoulder-taps", name: "Shoulder taps", type: "reps", mult: 1 },
      { id: "plank-down-dog", name: "Plank to down dog", type: "reps", mult: 1 },
    ],
  },
  {
    id: "chest",
    name: "Chest",
    about: "Pecs and the front of the shoulders",
    exercises: [
      { id: "pushup", name: "Push-ups", type: "reps", mult: 1 },
      { id: "incline-pushup", name: "Incline push-ups", type: "reps", mult: 1 },
      { id: "wide-pushup", name: "Wide push-ups", type: "reps", mult: 1 },
      { id: "decline-pushup", name: "Decline push-ups", type: "reps", mult: 2 },
      { id: "dips", name: "Dips", type: "reps", mult: 2 },
    ],
  },
  {
    id: "back",
    name: "Back",
    about: "Lats, upper back and lower back",
    exercises: [
      { id: "pullup", name: "Pull-ups", type: "reps", mult: 3 },
      { id: "inverted-row", name: "Table rows", type: "reps", mult: 2 },
      { id: "scap-pullup", name: "Scapular pull-ups", type: "reps", mult: 1 },
      { id: "superman", name: "Supermans", type: "reps", mult: 1 },
      { id: "dead-hang", name: "Dead hang", type: "hold", mult: 1 },
    ],
  },
  {
    id: "arms",
    name: "Arms",
    about: "Biceps, triceps and forearms",
    exercises: [
      { id: "diamond-pushup", name: "Diamond push-ups", type: "reps", mult: 2 },
      { id: "chinup", name: "Chin-ups", type: "reps", mult: 3 },
      { id: "bench-dip", name: "Bench dips", type: "reps", mult: 1 },
      { id: "close-pushup", name: "Close-grip push-ups", type: "reps", mult: 1 },
    ],
  },
  {
    id: "core",
    name: "Core",
    about: "Abs, obliques and deep core",
    exercises: [
      { id: "hollow-hold", name: "Hollow hold", type: "hold", mult: 2 },
      { id: "plank", name: "Plank", type: "hold", mult: 1 },
      { id: "side-plank", name: "Side plank", type: "hold", mult: 1 },
      { id: "leg-raise", name: "Leg raises", type: "reps", mult: 2 },
      { id: "mountain-climber", name: "Mountain climbers", type: "reps", mult: 1 },
    ],
  },
  {
    id: "legs",
    name: "Legs",
    about: "Quads, hamstrings, glutes and calves",
    exercises: [
      { id: "squat", name: "Squats", type: "reps", mult: 1 },
      { id: "lunge", name: "Lunges", type: "reps", mult: 1 },
      { id: "glute-bridge", name: "Glute bridges", type: "reps", mult: 1 },
      { id: "calf-raise", name: "Calf raises", type: "reps", mult: 1 },
      { id: "jump-squat", name: "Jump squats", type: "reps", mult: 2 },
      { id: "wall-sit", name: "Wall sit", type: "hold", mult: 1 },
    ],
  },
];

export function groupById(id) {
  return GROUPS.find((g) => g.id === id);
}

export function exerciseById(id) {
  for (const g of GROUPS) {
    const e = g.exercises.find((x) => x.id === id);
    if (e) return { ...e, group: g.id };
  }
  return null;
}

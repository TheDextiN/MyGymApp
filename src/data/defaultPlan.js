// Default weekly plan, 0 = Monday. Each row: [library key, name shown, sets, reps].
// The key picks the demo in public/exercises.json. Reps can be a number, a range ("6–10"),
// "8–12 each side", or timed ("30–60 sec").
const DAYS = {
  0: { Chest: [
    ["Barbell_Bench_Press_-_Medium_Grip", "Flat Bench Press", 4, "6–10"],
    ["Incline_Dumbbell_Press", "Incline Dumbbell Press", 3, "8–12"],
    ["Decline_Barbell_Bench_Press", "Decline Press or Chest Dips", 3, "8–12"],
    ["Cable_Crossover", "Cable Fly or Pec Deck", 3, "12–15"],
  ] },
  1: { Back: [
    ["Wide-Grip_Lat_Pulldown", "Lat Pulldown or Pull-Ups", 4, "6–10"],
    ["Seated_Cable_Rows", "Seated Cable Row", 3, "8–12"],
    ["One-Arm_Dumbbell_Row", "One-Arm Dumbbell Row", 3, "8–12 each side"],
    ["Straight-Arm_Pulldown", "Straight-Arm Pulldown", 3, "12–15"],
    ["Dumbbell_Shrug", "Dumbbell Shrug", 3, "10–15"],
    ["Hyperextensions_Back_Extensions", "Back Extension (light)", 2, "12–15"],
  ] },
  2: { Legs: [
    ["Barbell_Squat", "Squat", 4, "6–10"],
    ["Romanian_Deadlift", "Romanian Deadlift", 3, "8–10"],
    ["Barbell_Hip_Thrust", "Hip Thrust", 3, "8–12"],
    ["Leg_Extensions", "Leg Extension", 2, "12–15"],
    ["Lying_Leg_Curls", "Leg Curl", 3, "10–12"],
    ["Standing_Calf_Raises", "Standing Calf Raise", 2, "10–15"],
    ["Seated_Calf_Raise", "Seated Calf Raise", 2, "12–15"],
    // Longest day: skip these two first when short on time
    ["Thigh_Adductor", "Hip Adduction Machine", 2, "12–15"],
    ["Thigh_Abductor", "Hip Abduction Machine", 2, "12–15"],
  ] },
  3: {
    Shoulders: [
      ["Dumbbell_Shoulder_Press", "Seated Dumbbell Shoulder Press", 4, "8–10"],
      ["Side_Lateral_Raise", "Lateral Raise", 4, "12–15"],
      ["Reverse_Flyes", "Rear Delt Fly", 3, "12–15"],
      ["Face_Pull", "Face Pull", 3, "12–15"],
    ],
    Core: [
      ["Hanging_Leg_Raise", "Hanging Knee Raise", 3, "10–15"],
      ["Cable_Crunch", "Cable Crunch", 2, "12–15"],
      ["Standing_Cable_Wood_Chop", "Cable Woodchop", 3, "12 each side"],
      ["Plank", "Plank", 3, "30–60 sec"],
    ],
  },
  4: { Arms: [
    ["Barbell_Curl", "Barbell Curl", 3, "8–12"],
    ["Close-Grip_Barbell_Bench_Press", "Close-Grip Bench Press", 3, "8–10"],
    ["Incline_Dumbbell_Curl", "Incline Dumbbell Curl", 3, "10–12"],
    ["Triceps_Pushdown_-_Rope_Attachment", "Triceps Rope Pushdown", 3, "10–15"],
    ["Hammer_Curls", "Hammer Curl", 3, "10–12"],
    ["Standing_Dumbbell_Triceps_Extension", "Overhead Triceps Extension", 3, "10–12"],
    ["Palms-Up_Barbell_Wrist_Curl_Over_A_Bench", "Wrist Curl", 3, "12–15"],
    ["Palms-Down_Wrist_Curl_Over_A_Bench", "Reverse Wrist Curl", 2, "12–15"],
  ] },
  5: {}, // rest
  6: {}, // rest
};

// { 0..6: [{ uid, key, name, group, sets, reps }] }
export default Object.fromEntries(Object.entries(DAYS).map(([day, groups]) => [
  day,
  Object.entries(groups).flatMap(([group, rows]) =>
    rows.map(([key, name, sets, reps]) => ({ uid: `d${day}${key}`, key, name, group, sets, reps }))),
]));

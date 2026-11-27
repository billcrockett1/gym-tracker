// The starting lists, added the first time the app opens.
// Built from your own list of Saltmarsh's equipment (20 Nov 2026).
// The bench isn't listed as equipment because it doesn't carry the weight.
// Cardio machines are exercises with no equipment list: each machine is its own history.

import type { Equipment, Exercise, Part } from "./types";

export const PARTS: Part[] = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms", "Legs", "Core / Abs", "Cardio"];

// How many exercises "Suggested" picks for each body part.
export const SLOTS: Record<Part, number> = {
  Chest: 3,
  Back: 3,
  Shoulders: 3,
  Legs: 3,
  Biceps: 2,
  Triceps: 2,
  Forearms: 2,
  "Core / Abs": 2,
  Cardio: 1,
};

export const SEED_EQUIPMENT: Omit<Equipment, "createdAt">[] = [
  { id: "dumbbells", name: "Dumbbells", addOns: [] },
  { id: "barbell", name: "Short barbell", addOns: [] },
  { id: "ezbar", name: "EZ bar", addOns: [] },
  { id: "kettlebells", name: "Kettlebells", addOns: [] },
  { id: "sandbags", name: "Sandbags", addOns: [] },
  { id: "cable1", name: "Cable 1 (left)", addOns: [] },
  { id: "cable2", name: "Cable 2 (right)", addOns: [] },
  { id: "cables", name: "Both cables (per side)", addOns: [] },
  { id: "latpulldown", name: "Lat pulldown machine", addOns: [] },
  { id: "chestpress", name: "Chest press machine", addOns: [] },
  { id: "shoulderpress", name: "Shoulder press machine", addOns: [] },
  { id: "legpress", name: "Leg press machine", addOns: [] },
  { id: "legcurl", name: "Leg curl machine", addOns: [] },
  { id: "legext", name: "Leg extension machine", addOns: [] },
  { id: "bodyweight", name: "Bodyweight", addOns: [] },
];

// main / also = muscles worked; hint = short emphasis label; why = one-line reason.
// Wording says "emphasis", never "isolates": several muscles always work together.
export const SEED_EXERCISES: Exercise[] = [
  {"id": "x-machine-chest-press", "name": "Machine chest press", "part": "Chest", "equipmentIds": ["chestpress"], "custom": false, "main": "Chest (middle)", "also": "Front delts, triceps", "hint": "", "why": ""},
  {"id": "x-dumbbell-bench-press", "name": "Dumbbell bench press", "part": "Chest", "equipmentIds": ["dumbbells"], "custom": false, "main": "Chest (middle)", "also": "Front delts, triceps", "hint": "", "why": ""},
  {"id": "x-barbell-bench-press", "name": "Barbell bench press", "part": "Chest", "equipmentIds": ["barbell"], "custom": false, "main": "Chest (middle)", "also": "Front delts, triceps", "hint": "", "why": ""},
  {"id": "x-incline-dumbbell-press", "name": "Incline dumbbell press", "part": "Chest", "equipmentIds": ["dumbbells"], "custom": false, "main": "Chest (upper)", "also": "Front delts, triceps, chest (middle)", "hint": "Upper chest emphasis", "why": "The incline angle shifts more of the work to the upper chest. Needs a bench that tilts up."},
  {"id": "x-dumbbell-fly", "name": "Dumbbell fly", "part": "Chest", "equipmentIds": ["dumbbells"], "custom": false, "main": "Chest (middle)", "also": "Front delts", "hint": "", "why": ""},
  {"id": "x-cable-fly", "name": "Cable fly", "part": "Chest", "equipmentIds": ["cables", "cable1", "cable2"], "custom": false, "main": "Chest (middle)", "also": "Front delts, chest (upper or lower, by cable height)", "hint": "", "why": "Pulling from high to low works more of the lower chest; low to high works more of the upper chest. Log the weight on each side."},
  {"id": "x-push-up", "name": "Push-up", "part": "Chest", "equipmentIds": ["bodyweight"], "custom": false, "main": "Chest (middle)", "also": "Front delts, triceps, core", "hint": "", "why": ""},
  {"id": "x-lat-pulldown", "name": "Lat pulldown", "part": "Back", "equipmentIds": ["latpulldown"], "custom": false, "main": "Lats", "also": "Biceps, rhomboids, lower traps, rear delts", "hint": "", "why": ""},
  {"id": "x-chest-supported-dumbbell-row", "name": "Chest-supported dumbbell row", "part": "Back", "equipmentIds": ["dumbbells"], "custom": false, "main": "Lats, rhomboids, middle traps", "also": "Rear delts, biceps", "hint": "Upper back emphasis", "why": "Lying chest-down on the tilted bench stops you using your lower back or swinging, so the upper back does the work."},
  {"id": "x-standing-single-arm-cable-row", "name": "Standing single-arm cable row", "part": "Back", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Lats, rhomboids, middle traps", "also": "Rear delts, biceps, core", "hint": "", "why": ""},
  {"id": "x-one-arm-dumbbell-row", "name": "One-arm dumbbell row", "part": "Back", "equipmentIds": ["dumbbells"], "custom": false, "main": "Lats, rhomboids, middle traps", "also": "Rear delts, biceps", "hint": "", "why": ""},
  {"id": "x-barbell-row", "name": "Barbell row", "part": "Back", "equipmentIds": ["barbell"], "custom": false, "main": "Lats, rhomboids, middle traps", "also": "Rear delts, biceps, lower back, hamstrings", "hint": "", "why": ""},
  {"id": "x-straight-arm-pulldown", "name": "Straight-arm pulldown", "part": "Back", "equipmentIds": ["cable1", "cable2", "latpulldown"], "custom": false, "main": "Lats", "also": "Triceps (long head), core", "hint": "Lat emphasis", "why": "Straight arms take the biceps mostly out of it, so the lats do more of the work."},
  {"id": "x-dumbbell-shrug", "name": "Dumbbell shrug", "part": "Back", "equipmentIds": ["dumbbells"], "custom": false, "main": "Upper traps", "also": "Forearms (grip)", "hint": "", "why": ""},
  {"id": "x-machine-shoulder-press", "name": "Machine shoulder press", "part": "Shoulders", "equipmentIds": ["shoulderpress"], "custom": false, "main": "Front delts", "also": "Side delts, triceps, upper traps", "hint": "", "why": ""},
  {"id": "x-dumbbell-shoulder-press", "name": "Dumbbell shoulder press", "part": "Shoulders", "equipmentIds": ["dumbbells"], "custom": false, "main": "Front delts", "also": "Side delts, triceps, upper traps", "hint": "", "why": ""},
  {"id": "x-lateral-raise", "name": "Lateral raise", "part": "Shoulders", "equipmentIds": ["dumbbells", "cable1", "cable2"], "custom": false, "main": "Side delts", "also": "Upper traps, front delts", "hint": "Side delt emphasis", "why": "Raising out to the side puts most of the work on the side delts."},
  {"id": "x-front-raise", "name": "Front raise", "part": "Shoulders", "equipmentIds": ["dumbbells"], "custom": false, "main": "Front delts", "also": "Chest (upper)", "hint": "", "why": ""},
  {"id": "x-rear-delt-fly", "name": "Rear delt fly", "part": "Shoulders", "equipmentIds": ["dumbbells"], "custom": false, "main": "Rear delts", "also": "Rhomboids, middle traps", "hint": "Rear delt emphasis", "why": ""},
  {"id": "x-face-pull", "name": "Face pull", "part": "Shoulders", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Rear delts, middle traps", "also": "Rhomboids, side delts", "hint": "", "why": ""},
  {"id": "x-upright-row", "name": "Upright row", "part": "Shoulders", "equipmentIds": ["ezbar", "dumbbells"], "custom": false, "main": "Side delts, upper traps", "also": "Front delts, biceps", "hint": "", "why": ""},
  {"id": "x-dumbbell-curl", "name": "Dumbbell curl", "part": "Biceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Biceps (both heads)", "also": "Brachialis, brachioradialis", "hint": "", "why": ""},
  {"id": "x-ez-bar-curl", "name": "EZ bar curl", "part": "Biceps", "equipmentIds": ["ezbar"], "custom": false, "main": "Biceps (both heads)", "also": "Brachialis, brachioradialis", "hint": "", "why": ""},
  {"id": "x-hammer-curl", "name": "Hammer curl", "part": "Biceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Brachialis, brachioradialis", "also": "Biceps (both heads)", "hint": "Brachialis emphasis", "why": "The thumbs-up grip moves work from the biceps onto the brachialis and brachioradialis."},
  {"id": "x-incline-dumbbell-curl", "name": "Incline dumbbell curl", "part": "Biceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Biceps (long head)", "also": "Biceps (short head), brachialis", "hint": "Long head emphasis", "why": "Your arms hang behind your body, which stretches the long head and gives it more of the work. Needs a bench that tilts up."},
  {"id": "x-concentration-curl", "name": "Concentration curl", "part": "Biceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Biceps (both heads)", "also": "Brachialis", "hint": "", "why": ""},
  {"id": "x-spider-curl", "name": "Spider curl", "part": "Biceps", "equipmentIds": ["dumbbells", "ezbar"], "custom": false, "main": "Biceps (short head)", "also": "Biceps (long head), brachialis", "hint": "Short head emphasis", "why": "Lying chest-down on the tilted bench, your arms hang in front of your body like on a preacher pad, so the short head does more of the work. Both heads still work."},
  {"id": "x-cable-curl", "name": "Cable curl", "part": "Biceps", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Biceps (both heads)", "also": "Brachialis, brachioradialis", "hint": "", "why": ""},
  {"id": "x-cable-pushdown", "name": "Cable pushdown", "part": "Triceps", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Triceps (lateral and medial heads)", "also": "Triceps (long head)", "hint": "Lateral and medial emphasis", "why": "With your arms at your sides, the lateral and medial heads do more of the work than the long head."},
  {"id": "x-overhead-cable-extension", "name": "Overhead cable extension", "part": "Triceps", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Triceps (long head)", "also": "Triceps (lateral and medial heads)", "hint": "Long head emphasis", "why": "Arms overhead stretch the long head, so it does more of the work. All three heads still work."},
  {"id": "x-dumbbell-overhead-extension", "name": "Dumbbell overhead extension", "part": "Triceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Triceps (long head)", "also": "Triceps (lateral and medial heads)", "hint": "Long head emphasis", "why": "Arms overhead stretch the long head, so it does more of the work. All three heads still work."},
  {"id": "x-skull-crusher", "name": "Skull crusher", "part": "Triceps", "equipmentIds": ["ezbar", "dumbbells"], "custom": false, "main": "Triceps (all three heads)", "also": "", "hint": "", "why": ""},
  {"id": "x-dumbbell-kickback", "name": "Dumbbell kickback", "part": "Triceps", "equipmentIds": ["dumbbells"], "custom": false, "main": "Triceps (all three heads)", "also": "Rear delts", "hint": "", "why": ""},
  {"id": "x-bench-dip", "name": "Bench dip", "part": "Triceps", "equipmentIds": ["bodyweight"], "custom": false, "main": "Triceps (all three heads)", "also": "Front delts, chest (lower)", "hint": "", "why": ""},
  {"id": "x-wrist-curl", "name": "Wrist curl", "part": "Forearms", "equipmentIds": ["dumbbells", "ezbar"], "custom": false, "main": "Wrist flexors", "also": "", "hint": "", "why": ""},
  {"id": "x-reverse-wrist-curl", "name": "Reverse wrist curl", "part": "Forearms", "equipmentIds": ["dumbbells", "ezbar"], "custom": false, "main": "Wrist extensors", "also": "", "hint": "", "why": ""},
  {"id": "x-reverse-curl", "name": "Reverse curl", "part": "Forearms", "equipmentIds": ["ezbar", "dumbbells", "cable1", "cable2"], "custom": false, "main": "Brachioradialis", "also": "Brachialis, wrist extensors, biceps", "hint": "Brachioradialis emphasis", "why": "The overhand grip takes work off the biceps and puts it on the brachioradialis."},
  {"id": "x-farmer-s-carry", "name": "Farmer's carry", "part": "Forearms", "equipmentIds": ["dumbbells", "kettlebells", "sandbags"], "custom": false, "main": "Wrist flexors (grip)", "also": "Upper traps, core", "hint": "", "why": ""},
  {"id": "x-leg-press", "name": "Leg press", "part": "Legs", "equipmentIds": ["legpress"], "custom": false, "main": "Quads, glutes (maximus)", "also": "Adductors, hamstrings", "hint": "", "why": ""},
  {"id": "x-leg-extension", "name": "Leg extension", "part": "Legs", "equipmentIds": ["legext"], "custom": false, "main": "Quads (all four heads)", "also": "", "hint": "Quads only", "why": "Works the quads with almost no help from other muscles."},
  {"id": "x-leg-curl", "name": "Leg curl", "part": "Legs", "equipmentIds": ["legcurl"], "custom": false, "main": "Hamstrings", "also": "Calves (gastrocnemius)", "hint": "Hamstrings only", "why": "Works the hamstrings with very little help from other muscles."},
  {"id": "x-goblet-squat", "name": "Goblet squat", "part": "Legs", "equipmentIds": ["dumbbells", "kettlebells"], "custom": false, "main": "Quads, glutes (maximus)", "also": "Adductors, core", "hint": "", "why": ""},
  {"id": "x-sandbag-squat", "name": "Sandbag squat", "part": "Legs", "equipmentIds": ["sandbags"], "custom": false, "main": "Quads, glutes (maximus)", "also": "Adductors, core, upper back", "hint": "", "why": ""},
  {"id": "x-romanian-deadlift", "name": "Romanian deadlift", "part": "Legs", "equipmentIds": ["barbell", "dumbbells", "kettlebells"], "custom": false, "main": "Hamstrings, glutes (maximus)", "also": "Lower back, adductors", "hint": "", "why": ""},
  {"id": "x-walking-lunge", "name": "Walking lunge", "part": "Legs", "equipmentIds": ["dumbbells", "bodyweight"], "custom": false, "main": "Quads, glutes (maximus)", "also": "Glutes (medius), adductors, hamstrings", "hint": "", "why": ""},
  {"id": "x-split-squat", "name": "Split squat", "part": "Legs", "equipmentIds": ["dumbbells", "bodyweight"], "custom": false, "main": "Quads, glutes (maximus)", "also": "Glutes (medius), adductors", "hint": "", "why": ""},
  {"id": "x-kettlebell-swing", "name": "Kettlebell swing", "part": "Legs", "equipmentIds": ["kettlebells"], "custom": false, "main": "Glutes (maximus), hamstrings", "also": "Lower back, core", "hint": "", "why": ""},
  {"id": "x-hip-thrust", "name": "Hip thrust", "part": "Legs", "equipmentIds": ["barbell", "dumbbells"], "custom": false, "main": "Glutes (maximus)", "also": "Hamstrings, glutes (medius)", "hint": "Glute emphasis", "why": ""},
  {"id": "x-calf-raise", "name": "Calf raise", "part": "Legs", "equipmentIds": ["dumbbells", "legpress"], "custom": false, "main": "Calves (gastrocnemius)", "also": "Calves (soleus)", "hint": "", "why": "Straight legs favour the gastrocnemius. On the leg press, push with your toes on the bottom edge of the plate."},
  {"id": "x-sit-up-ab-crunch-frame", "name": "Sit-up (ab crunch frame)", "part": "Core / Abs", "equipmentIds": ["bodyweight"], "custom": false, "main": "Rectus abdominis", "also": "Obliques", "hint": "", "why": ""},
  {"id": "x-crunch", "name": "Crunch", "part": "Core / Abs", "equipmentIds": ["bodyweight"], "custom": false, "main": "Rectus abdominis", "also": "Obliques", "hint": "", "why": ""},
  {"id": "x-cable-crunch", "name": "Cable crunch", "part": "Core / Abs", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Rectus abdominis", "also": "Obliques", "hint": "", "why": ""},
  {"id": "x-plank", "name": "Plank", "part": "Core / Abs", "equipmentIds": ["bodyweight"], "custom": false, "main": "Transverse abdominis, rectus abdominis", "also": "Obliques", "hint": "", "why": ""},
  {"id": "x-russian-twist", "name": "Russian twist", "part": "Core / Abs", "equipmentIds": ["dumbbells", "kettlebells", "sandbags"], "custom": false, "main": "Obliques (both)", "also": "Rectus abdominis", "hint": "Oblique emphasis", "why": ""},
  {"id": "x-cable-woodchop", "name": "Cable woodchop", "part": "Core / Abs", "equipmentIds": ["cable1", "cable2"], "custom": false, "main": "Obliques (both)", "also": "Transverse abdominis, front delts", "hint": "Oblique emphasis", "why": ""},
  {"id": "x-treadmill", "name": "Treadmill", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "tread", "main": "Heart and lungs", "also": "Legs (general)", "hint": "", "why": ""},
  {"id": "x-rowing-machine", "name": "Rowing machine", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "level", "main": "Heart and lungs", "also": "Legs, back (lats), arms", "hint": "", "why": ""},
  {"id": "x-exercise-bike", "name": "Exercise bike", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "level", "main": "Heart and lungs", "also": "Quads, glutes, calves", "hint": "", "why": ""},
  {"id": "x-spin-bike", "name": "Spin bike", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "level", "main": "Heart and lungs", "also": "Quads, glutes, calves", "hint": "", "why": ""},
  {"id": "x-cross-trainer", "name": "Cross trainer", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "level", "main": "Heart and lungs", "also": "Legs, arms (light)", "hint": "", "why": ""},
  {"id": "x-stair-climber", "name": "Stair climber", "part": "Cardio", "equipmentIds": [], "custom": false, "cardio": "level", "main": "Heart and lungs", "also": "Glutes, quads, calves", "hint": "", "why": ""},
];

export const NOTE_TAGS = [
  "Too light",
  "Too heavy",
  "Last reps hard",
  "Form slipped",
  "Wrong muscle",
  "Pain / discomfort",
  "Reduced weight",
  "Changed equipment",
  "Try different weight next time",
];

export const CARDIO_TAGS = ["Felt easy", "Felt hard", "Pain / discomfort", "Go faster next time", "Go longer next time"];

export const PAIN_TAG = "Pain / discomfort";

// Your set style: 1 warm-up, then 2 working sets aiming for 8–12 reps.
export const WORK_SETS = 2;
export const TOP_REPS = 12;

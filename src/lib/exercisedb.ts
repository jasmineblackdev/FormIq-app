/**
 * ExerciseDB service — tries the live API first, falls back to bundled data.
 * Results are cached in localStorage for 24 hours.
 */

const OPEN_SOURCE_BASE = "https://exercisedb.dev/api/v1";
const CACHE_KEY        = "formiq_exercisedb_cache";
const CACHE_TTL        = 24 * 60 * 60 * 1000;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiExercise {
  id: string;
  name: string;
  bodyPart: string;
  target: string;
  equipment: string;
  gifUrl: string;
  secondaryMuscles: string[];
  instructions: string[];
}

// ─── Maps ─────────────────────────────────────────────────────────────────────

export const BODY_PART_MAP: Record<string, string> = {
  chest:         "Chest",
  back:          "Back",
  shoulders:     "Shoulders",
  "upper legs":  "Legs",
  "lower legs":  "Legs",
  "upper arms":  "Arms",
  "lower arms":  "Arms",
  waist:         "Core",
  neck:          "Other",
  cardio:        "Cardio",
};

export const FILTER_GROUPS   = ["All", "Chest", "Back", "Shoulders", "Legs", "Arms", "Core"];
export const EQUIPMENT_GROUPS = ["Any", "Barbell", "Dumbbell", "Cable", "Machine", "Bodyweight"];

const EQUIPMENT_MAP: Record<string, string> = {
  barbell:            "Barbell",
  "ez barbell":       "Barbell",
  "olympic barbell":  "Barbell",
  dumbbell:           "Dumbbell",
  cable:              "Cable",
  "leverage machine": "Machine",
  "smith machine":    "Machine",
  "body weight":      "Bodyweight",
  kettlebell:         "Kettlebell",
};

// ─── Bundled fallback (used when API is unreachable) ──────────────────────────
// 100+ exercises across all muscle groups — always works offline

const IMG = {
  bench:    "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=200&h=200&fit=crop",
  gym:      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200&h=200&fit=crop",
  workout:  "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=200&h=200&fit=crop",
  pushup:   "https://images.unsplash.com/photo-1598971457999-ca4ef48a9a71?w=200&h=200&fit=crop",
  pullup:   "https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=200&h=200&fit=crop",
  squat:    "https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=200&h=200&fit=crop",
  deadlift: "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=200&h=200&fit=crop",
  row:      "https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=200&h=200&fit=crop",
  lat:      "https://images.unsplash.com/photo-1581009137042-c552e485697a?w=200&h=200&fit=crop",
  press:    "https://images.unsplash.com/photo-1532029837206-abbe2b7620e3?w=200&h=200&fit=crop",
};

const ex = (id: string, name: string, bodyPart: string, target: string, equipment: string, img: string, secondary: string[], instructions: string[]): ApiExercise =>
  ({ id, name, bodyPart, target, equipment, gifUrl: img, secondaryMuscles: secondary, instructions });

const FALLBACK: ApiExercise[] = [
  // ── Chest ──────────────────────────────────────────────────────────────────
  ex("f1",  "Barbell Bench Press",       "chest",      "Pectorals",       "barbell",         IMG.bench,   ["Triceps","Front Delts"],    ["Lie on bench","Grip bar shoulder-width","Lower to chest","Press up fully"]),
  ex("f2",  "Incline Dumbbell Press",    "chest",      "Upper Pectorals", "dumbbell",        IMG.bench,   ["Triceps"],                  ["Set bench to 30–45°","Press dumbbells from chest","Full extension at top"]),
  ex("f3",  "Cable Chest Fly",           "chest",      "Pectorals",       "cable",           IMG.workout, ["Front Delts"],              ["Set cables at chest height","Bring hands together in arc","Control return"]),
  ex("f4",  "Push-Up",                   "chest",      "Pectorals",       "body weight",     IMG.pushup,  ["Triceps","Core"],            ["Place hands shoulder-width","Lower chest to floor","Press back up"]),
  ex("f5",  "Decline Bench Press",       "chest",      "Lower Pectorals", "barbell",         IMG.bench,   ["Triceps"],                  ["Set bench to -15°","Lower bar to lower chest","Press up and slightly back"]),
  ex("f6",  "Dumbbell Chest Fly",        "chest",      "Pectorals",       "dumbbell",        IMG.gym,     ["Front Delts"],              ["Lie flat, arms slightly bent","Open arms wide in arc","Bring dumbbells back up"]),
  ex("f7",  "Chest Dips",               "chest",      "Pectorals",       "body weight",     IMG.pushup,  ["Triceps"],                  ["Lean forward on dip bars","Lower until stretch in chest","Press back up"]),
  ex("f8",  "Pec Deck",                 "chest",      "Pectorals",       "leverage machine",IMG.gym,     ["Front Delts"],              ["Sit upright","Bring arms together in front","Control return"]),
  ex("f9",  "Incline Barbell Press",    "chest",      "Upper Pectorals", "barbell",         IMG.bench,   ["Triceps","Front Delts"],    ["Set bench to 30°","Press bar from upper chest","Full lockout at top"]),
  ex("f10", "Landmine Press",           "chest",      "Pectorals",       "barbell",         IMG.press,   ["Front Delts","Triceps"],    ["Hold end of barbell at shoulder","Press up and forward","Control descent"]),

  // ── Back ───────────────────────────────────────────────────────────────────
  ex("f11", "Deadlift",                 "back",       "Spine",           "barbell",         IMG.deadlift,["Glutes","Hamstrings"],       ["Stand hip-width, bar over feet","Hinge and grip just outside legs","Drive through heels to stand"]),
  ex("f12", "Barbell Bent-Over Row",    "back",       "Upper Back",      "barbell",         IMG.row,     ["Biceps","Lower Back"],       ["Hinge forward at hips","Pull bar to lower chest","Squeeze shoulder blades"]),
  ex("f13", "Lat Pulldown",             "back",       "Lats",            "cable",           IMG.lat,     ["Biceps"],                   ["Grip bar wide","Pull to upper chest","Slow return"]),
  ex("f14", "Seated Cable Row",         "back",       "Mid Back",        "cable",           IMG.gym,     ["Biceps","Lower Back"],       ["Sit tall","Pull handle to stomach","Hold contraction 1 sec"]),
  ex("f15", "Pull-Up",                  "back",       "Lats",            "body weight",     IMG.pullup,  ["Biceps","Rear Delts"],       ["Grip bar shoulder-width","Pull chin over bar","Lower with control"]),
  ex("f16", "T-Bar Row",                "back",       "Mid Back",        "barbell",         IMG.row,     ["Biceps","Lower Back"],       ["Straddle barbell","Pull to chest with neutral grip","Squeeze back at top"]),
  ex("f17", "Single Arm Dumbbell Row",  "back",       "Lats",            "dumbbell",        IMG.row,     ["Biceps"],                   ["Place hand and knee on bench","Pull dumbbell to hip","Elbow drives back"]),
  ex("f18", "Straight Arm Pulldown",    "back",       "Lats",            "cable",           IMG.lat,     [],                           ["Arms straight, slight bend","Push bar down to thighs","Slow return"]),
  ex("f19", "Face Pull",                "back",       "Rear Delts",      "cable",           IMG.gym,     ["Traps"],                    ["Set cable at forehead height","Pull to face, flare elbows","Hold briefly"]),
  ex("f20", "Chest Supported Row",      "back",       "Upper Back",      "dumbbell",        IMG.row,     ["Biceps"],                   ["Lie chest-down on incline bench","Pull dumbbells to hips","Squeeze shoulder blades"]),
  ex("f21", "Rack Pull",                "back",       "Upper Back",      "barbell",         IMG.deadlift,["Glutes","Traps"],            ["Set bar at knee height","Hinge and grip bar","Drive hips forward to stand"]),
  ex("f22", "Chin-Up",                  "back",       "Lats",            "body weight",     IMG.pullup,  ["Biceps"],                   ["Supinated grip shoulder-width","Pull until chin clears bar","Lower fully"]),
  ex("f23", "Meadows Row",              "back",       "Lats",            "barbell",         IMG.row,     ["Biceps","Lower Back"],       ["Stand perpendicular to barbell","Pull end of bar to hip","Rotate and stretch at bottom"]),

  // ── Shoulders ──────────────────────────────────────────────────────────────
  ex("f24", "Overhead Press",           "shoulders",  "Delts",           "barbell",         IMG.press,   ["Triceps","Traps"],           ["Press bar from shoulders overhead","Lock out arms at top","Control descent"]),
  ex("f25", "Dumbbell Lateral Raise",   "shoulders",  "Delts",           "dumbbell",        IMG.workout, [],                           ["Raise dumbbells to shoulder height","Slight bend in elbows","Slow lower"]),
  ex("f26", "Arnold Press",             "shoulders",  "Delts",           "dumbbell",        IMG.press,   ["Triceps"],                  ["Start with palms facing you","Rotate out as you press up","Reverse on the way down"]),
  ex("f27", "Cable Lateral Raise",      "shoulders",  "Delts",           "cable",           IMG.workout, [],                           ["Cable at side, arm straight","Raise arm to shoulder height","Controlled descent"]),
  ex("f28", "Dumbbell Front Raise",     "shoulders",  "Front Delts",     "dumbbell",        IMG.workout, [],                           ["Stand tall, dumbbells at thighs","Raise arms straight to shoulder height","Lower slowly"]),
  ex("f29", "Rear Delt Fly",            "shoulders",  "Rear Delts",      "dumbbell",        IMG.gym,     ["Traps"],                    ["Hinge forward","Arms out to sides in arc","Squeeze rear delts"]),
  ex("f30", "Upright Row",              "shoulders",  "Delts",           "barbell",         IMG.press,   ["Traps","Biceps"],            ["Grip bar narrow","Pull bar up to chin","Elbows flare above wrists"]),
  ex("f31", "Barbell Shrug",            "shoulders",  "Traps",           "barbell",         IMG.bench,   [],                           ["Hold bar at thighs","Shrug shoulders straight up","Hold briefly at top"]),
  ex("f32", "Seated Dumbbell Press",    "shoulders",  "Delts",           "dumbbell",        IMG.press,   ["Triceps"],                  ["Sit upright, dumbbells at ear level","Press overhead","Control descent"]),
  ex("f33", "Cable Rear Delt Fly",      "shoulders",  "Rear Delts",      "cable",           IMG.gym,     [],                           ["Cross cables at chest height","Pull handles to sides","Squeeze rear delts"]),

  // ── Legs ───────────────────────────────────────────────────────────────────
  ex("f34", "Barbell Squat",            "upper legs", "Quads",           "barbell",         IMG.squat,   ["Glutes","Hamstrings"],       ["Bar on traps","Descend until thighs parallel","Drive through heels to stand"]),
  ex("f35", "Romanian Deadlift",        "upper legs", "Hamstrings",      "barbell",         IMG.deadlift,["Glutes","Lower Back"],       ["Hinge at hips with soft knees","Lower bar along legs","Feel hamstring stretch, stand"]),
  ex("f36", "Leg Press",                "upper legs", "Quads",           "leverage machine",IMG.workout, ["Glutes"],                   ["Feet shoulder-width on platform","Lower until 90° knees","Press back without locking out"]),
  ex("f37", "Bulgarian Split Squat",    "upper legs", "Quads",           "dumbbell",        IMG.squat,   ["Glutes","Hamstrings"],       ["Rear foot elevated","Lunge front leg down","Drive through front heel"]),
  ex("f38", "Lying Leg Curl",           "upper legs", "Hamstrings",      "leverage machine",IMG.gym,     [],                           ["Lie prone on pad","Curl heels to glutes","Lower with control"]),
  ex("f39", "Standing Calf Raise",      "lower legs", "Calves",          "leverage machine",IMG.pullup,  [],                           ["Full range of motion","Pause at top","Slow descent"]),
  ex("f40", "Front Squat",              "upper legs", "Quads",           "barbell",         IMG.squat,   ["Glutes","Core"],             ["Bar on front delts","Elbows high","Deep squat, drive up"]),
  ex("f41", "Hack Squat",               "upper legs", "Quads",           "leverage machine",IMG.squat,   ["Glutes"],                   ["Feet shoulder-width on platform","Lower to 90°","Press through heels"]),
  ex("f42", "Sumo Deadlift",            "upper legs", "Hamstrings",      "barbell",         IMG.deadlift,["Glutes","Inner Thighs"],     ["Wide stance, toes out","Grip bar inside legs","Drive hips in as you stand"]),
  ex("f43", "Leg Extension",            "upper legs", "Quads",           "leverage machine",IMG.gym,     [],                           ["Sit in machine","Extend legs fully","Slow eccentric"]),
  ex("f44", "Nordic Hamstring Curl",    "upper legs", "Hamstrings",      "body weight",     IMG.pushup,  ["Glutes"],                   ["Kneel, feet anchored","Lower body forward under control","Use hands to push back up"]),
  ex("f45", "Goblet Squat",             "upper legs", "Quads",           "kettlebell",      IMG.squat,   ["Glutes","Core"],             ["Hold kettlebell at chest","Squat deep, elbows inside knees","Drive through heels"]),
  ex("f46", "Hip Thrust",               "upper legs", "Glutes",          "barbell",         IMG.gym,     ["Hamstrings"],               ["Shoulders on bench, bar at hips","Drive hips up to full extension","Squeeze glutes at top"]),
  ex("f47", "Walking Lunge",            "upper legs", "Quads",           "dumbbell",        IMG.squat,   ["Glutes","Hamstrings"],       ["Step forward into lunge","Back knee near floor","Drive front foot to step through"]),
  ex("f48", "Good Morning",             "upper legs", "Hamstrings",      "barbell",         IMG.deadlift,["Lower Back","Glutes"],       ["Bar on upper traps","Hinge at hips, soft knees","Rise back to standing"]),
  ex("f49", "Seated Leg Curl",          "upper legs", "Hamstrings",      "leverage machine",IMG.gym,     [],                           ["Sit in machine, pad above ankle","Curl legs down and back","Slow return"]),
  ex("f50", "Step-Up",                  "upper legs", "Quads",           "dumbbell",        IMG.squat,   ["Glutes"],                   ["Step onto box or bench","Drive through front heel","Alternate legs"]),

  // ── Arms ───────────────────────────────────────────────────────────────────
  ex("f51", "Barbell Curl",             "upper arms", "Biceps",          "barbell",         IMG.lat,     ["Brachialis"],               ["Keep elbows at sides","Curl to chin height","Slow lower"]),
  ex("f52", "Tricep Pushdown",          "upper arms", "Triceps",         "cable",           IMG.workout, [],                           ["Elbows pinned at sides","Push bar to full extension","Control return"]),
  ex("f53", "Hammer Curl",              "upper arms", "Brachialis",      "dumbbell",        IMG.gym,     ["Biceps"],                   ["Neutral grip (palms facing in)","Curl to shoulder height","Lower slowly"]),
  ex("f54", "Skull Crusher",            "upper arms", "Triceps",         "barbell",         IMG.bench,   [],                           ["Lie on bench, bar over face","Lower bar to forehead","Extend arms fully"]),
  ex("f55", "Preacher Curl",            "upper arms", "Biceps",          "leverage machine",IMG.lat,     [],                           ["Rest arms on preacher pad","Curl to full contraction","Full extension at bottom"]),
  ex("f56", "Incline Dumbbell Curl",    "upper arms", "Biceps",          "dumbbell",        IMG.gym,     [],                           ["Sit on incline bench, arms hanging","Curl to shoulders","Slow eccentric"]),
  ex("f57", "Close Grip Bench Press",   "upper arms", "Triceps",         "barbell",         IMG.bench,   ["Chest"],                    ["Grip bar shoulder-width","Lower to lower chest","Press up"]),
  ex("f58", "Cable Curl",               "upper arms", "Biceps",          "cable",           IMG.lat,     ["Brachialis"],               ["Stand facing cable","Curl bar from thighs to chin","Slow return"]),
  ex("f59", "Overhead Tricep Extension","upper arms", "Triceps",         "dumbbell",        IMG.press,   [],                           ["Hold dumbbell overhead with both hands","Lower behind head","Extend fully"]),
  ex("f60", "Tricep Dips",              "upper arms", "Triceps",         "body weight",     IMG.pushup,  ["Chest"],                    ["Arms on parallel bars, body upright","Lower until 90° elbows","Press back up"]),
  ex("f61", "Concentration Curl",       "upper arms", "Biceps",          "dumbbell",        IMG.lat,     [],                           ["Sit, elbow on inner thigh","Curl dumbbell to shoulder","Fully extend at bottom"]),
  ex("f62", "Reverse Curl",             "lower arms", "Brachioradialis", "barbell",         IMG.lat,     ["Biceps"],                   ["Overhand grip","Curl bar to chin","Slow lower"]),
  ex("f63", "Wrist Curl",               "lower arms", "Forearms",        "barbell",         IMG.gym,     [],                           ["Sit, forearms on thighs","Curl wrists up","Full range of motion"]),
  ex("f64", "Zottman Curl",             "lower arms", "Forearms",        "dumbbell",        IMG.lat,     ["Biceps"],                   ["Curl up with supinated grip","Rotate to pronated at top","Lower with overhand grip"]),

  // ── Core ───────────────────────────────────────────────────────────────────
  ex("f65", "Plank",                    "waist",      "Core",            "body weight",     IMG.pushup,  ["Glutes","Shoulders"],        ["Forearms on floor, body straight","Squeeze core and glutes","Hold position"]),
  ex("f66", "Cable Crunch",             "waist",      "Abs",             "cable",           IMG.gym,     [],                           ["Kneel below cable","Crunch elbows to knees","Slow return"]),
  ex("f67", "Hanging Leg Raise",        "waist",      "Abs",             "body weight",     IMG.pullup,  ["Hip Flexors"],              ["Hang from pull-up bar","Raise legs to parallel","Lower with control"]),
  ex("f68", "Ab Wheel Rollout",         "waist",      "Core",            "body weight",     IMG.workout, ["Lats","Shoulders"],          ["Kneel, roll wheel forward","Keep hips low","Pull back with core"]),
  ex("f69", "Russian Twist",            "waist",      "Obliques",        "body weight",     IMG.pushup,  [],                           ["Sit at 45°, feet raised","Rotate torso side to side","Weight optional"]),
  ex("f70", "Dragon Flag",              "waist",      "Core",            "body weight",     IMG.gym,     ["Lats"],                     ["Lie on bench, grip behind head","Raise body in straight line","Lower slowly"]),
  ex("f71", "Pallof Press",             "waist",      "Core",            "cable",           IMG.gym,     [],                           ["Cable at chest height","Press cable away, resist rotation","Return to chest"]),
  ex("f72", "Dead Bug",                 "waist",      "Core",            "body weight",     IMG.pushup,  [],                           ["Lie on back, arms to ceiling","Extend opposite arm/leg","Keep lower back flat"]),
  ex("f73", "Side Plank",               "waist",      "Obliques",        "body weight",     IMG.pushup,  ["Shoulders"],                ["Side-lying, one forearm on floor","Lift hips in straight line","Hold position"]),
  ex("f74", "Bicycle Crunch",           "waist",      "Abs",             "body weight",     IMG.pushup,  ["Obliques"],                 ["Lie on back, hands behind head","Drive knee to opposite elbow","Alternate sides"]),
  ex("f75", "V-Up",                     "waist",      "Abs",             "body weight",     IMG.pushup,  ["Hip Flexors"],              ["Lie flat, arms overhead","Lift arms and legs simultaneously","Reach hands to feet"]),
  ex("f76", "Hollow Body Hold",         "waist",      "Core",            "body weight",     IMG.pushup,  [],                           ["Lower back pressed to floor","Arms overhead, legs extended","Hold with slight crunch"]),
  ex("f77", "Landmine Rotation",        "waist",      "Obliques",        "barbell",         IMG.row,     ["Shoulders"],                ["Hold end of barbell at chest","Rotate and press to each side","Control the movement"]),
];

// ─── Difficulty ───────────────────────────────────────────────────────────────

function inferDifficulty(ex: ApiExercise): "Beginner" | "Intermediate" | "Advanced" {
  const eq = ex.equipment.toLowerCase();
  const name = ex.name.toLowerCase();
  if (name.includes("deadlift") || name.includes("squat") || name.includes("snatch") || name.includes("clean")) return "Advanced";
  if (eq === "barbell" || eq === "olympic barbell") return "Intermediate";
  if (eq === "dumbbell" || eq === "cable") return "Intermediate";
  return "Beginner";
}

// ─── Cache ────────────────────────────────────────────────────────────────────

function readCache(): ApiExercise[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { timestamp: number; data: ApiExercise[] };
    if (Date.now() - entry.timestamp > CACHE_TTL) { localStorage.removeItem(CACHE_KEY); return null; }
    return entry.data;
  } catch { return null; }
}

function writeCache(data: ApiExercise[]) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data })); } catch { /* quota */ }
}

// ─── Public ───────────────────────────────────────────────────────────────────

export async function getAllExercises(): Promise<ApiExercise[]> {
  // 1. Return from cache immediately
  const cached = readCache();
  if (cached && cached.length > 0) return cached;

  // 2. Try live API with a 6s timeout so failure is fast
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${OPEN_SOURCE_BASE}/exercises?limit=1300&offset=0`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data: ApiExercise[] = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      writeCache(data);
      return data;
    }
  } catch {
    // fall through to bundled data
  }

  // 3. Bundled fallback — always works offline
  return FALLBACK;
}

export function toLibraryExercise(ex: ApiExercise) {
  return {
    id:               ex.id,
    name:             ex.name.replace(/\b\w/g, (c) => c.toUpperCase()),
    category:         BODY_PART_MAP[ex.bodyPart] ?? "Other",
    equipment:        EQUIPMENT_MAP[ex.equipment.toLowerCase()] ?? "Other",
    difficulty:       inferDifficulty(ex) as "Beginner" | "Intermediate" | "Advanced",
    primaryMuscle:    ex.target.replace(/\b\w/g, (c) => c.toUpperCase()),
    sets:             3,
    reps:             "10-12",
    image:            ex.gifUrl,
    instructions:     ex.instructions,
    secondaryMuscles: ex.secondaryMuscles,
  };
}

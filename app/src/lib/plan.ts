// The programme the app starts with. Starting weights are placeholders.
export type Exercise = {
  id: string
  name: string
  sets: number
  lo: number
  hi: number
  rest: number
  /** kg to start with. null means there is no weight to log. */
  start: number | null
  step: number
  unit?: string
  side?: boolean
  pair?: boolean
  /** Good sessions needed in a row before adding weight. */
  need: 1 | 2
  cue: string
  swaps: string[]
}

const ex = (
  id: string,
  name: string,
  [sets, lo, hi, rest]: [number, number, number, number],
  start: number | null,
  step: number,
  need: 1 | 2,
  cue: string,
  swaps: string[] = [],
  more: Partial<Exercise> = {}
): Exercise => ({
  id,
  name,
  sets,
  lo,
  hi,
  rest,
  start,
  step,
  need,
  cue,
  swaps,
  ...more,
})

const side = { side: true }
const pair = { pair: true, unit: "kg each" }
const added = { unit: "kg added" }

export const EXERCISES: Exercise[] = [
  ex(
    "leg-press",
    "Leg press",
    [3, 10, 12, 90],
    20,
    5,
    1,
    "Hips stay on the pad. Stop just short of locking your knees.",
    ["box-squat", "leg-extension"]
  ),
  ex(
    "db-press",
    "Dumbbell press",
    [3, 8, 12, 90],
    5,
    2.5,
    2,
    "Elbows below shoulder height. Stop when your upper arms are level with your body.",
    ["floor-press", "machine-press"],
    pair
  ),
  ex(
    "cable-row",
    "Seated cable row",
    [3, 8, 12, 90],
    15,
    5,
    1,
    "Sit tall. Pull your elbows to your lower ribs.",
    ["one-arm-row", "supported-row"]
  ),
  ex(
    "leg-curl",
    "Seated leg curl",
    [2, 10, 15, 60],
    10,
    5,
    1,
    "Curl smoothly, return slowly. Keep your back still.",
    ["lying-curl", "glute-bridge"]
  ),
  ex(
    "ext-rotation",
    "Cable external rotation",
    [2, 12, 15, 60],
    2.5,
    1,
    2,
    "Towel between elbow and side. Keep it very light.",
    ["side-rotation"],
    side
  ),
  ex(
    "pallof",
    "Pallof press",
    [2, 8, 10, 60],
    5,
    2.5,
    2,
    "Press straight out, pause 2 seconds, do not twist.",
    ["bird-dog"],
    side
  ),
  ex(
    "box-squat",
    "Box squat",
    [3, 8, 12, 90],
    0,
    2.5,
    2,
    "Sit back slowly, touch lightly, stand up through your whole foot.",
    ["leg-press", "high-box-squat"],
    added
  ),
  ex(
    "push-up",
    "Incline push-up plus",
    [3, 6, 12, 90],
    null,
    0,
    2,
    "Hands on a fixed surface. Push a little further at the top.",
    ["wall-push-up"]
  ),
  ex(
    "pulldown",
    "Front lat pulldown",
    [3, 8, 12, 90],
    15,
    5,
    2,
    "Pull in front, to chin height. Never behind your neck.",
    ["straight-pulldown", "one-arm-row"]
  ),
  ex(
    "glute-bridge",
    "Glute bridge",
    [2, 12, 15, 60],
    0,
    2.5,
    2,
    "Squeeze your glutes. Stop in a straight line, do not arch.",
    ["bird-dog"],
    added
  ),
  ex(
    "rear-delt",
    "Cable rear-delt fly",
    [2, 12, 15, 60],
    2.5,
    1,
    2,
    "Soft elbow. Stop when your arm is in line with your body.",
    ["reverse-pec-deck"],
    side
  ),
  ex(
    "dead-bug",
    "Dead bug",
    [2, 6, 8, 60],
    null,
    0,
    2,
    "Lower back stays gently on the floor. One slow breath per rep.",
    ["bird-dog", "heel-slide"],
    side
  ),
  ex(
    "curl",
    "Dumbbell curl",
    [2, 10, 15, 60],
    5,
    2.5,
    2,
    "Elbows stay at your ribs. Do not lean back.",
    ["cable-curl"],
    pair
  ),
  ex(
    "pushdown",
    "Cable pushdown",
    [2, 10, 15, 60],
    10,
    2.5,
    2,
    "Elbows pinned to your sides."
  ),
  ex(
    "lateral-raise",
    "Dumbbell lateral raise",
    [2, 12, 15, 60],
    2.5,
    1,
    2,
    "Stop below shoulder height, thumbs slightly up.",
    ["cable-lateral"],
    pair
  ),
  ex(
    "calf-raise",
    "Supported calf raise",
    [2, 12, 15, 60],
    0,
    2.5,
    2,
    "Hold a rail. Skip it if your feet or ankles feel numb.",
    [],
    added
  ),
  ex(
    "leg-extension",
    "Leg extension",
    [3, 10, 12, 90],
    10,
    5,
    1,
    "Line your knees up with the pivot. Stop short of locking."
  ),
  ex(
    "floor-press",
    "Dumbbell floor press",
    [3, 8, 12, 90],
    5,
    2.5,
    2,
    "Lower until your upper arms touch the floor lightly.",
    [],
    pair
  ),
  ex(
    "machine-press",
    "Machine chest press",
    [3, 8, 12, 90],
    10,
    5,
    2,
    "Handles at mid-chest. Keep the range comfortable."
  ),
  ex(
    "one-arm-row",
    "One-arm cable row",
    [3, 8, 12, 90],
    7.5,
    2.5,
    1,
    "Pull your elbow to your ribs without turning.",
    [],
    side
  ),
  ex(
    "supported-row",
    "Chest-supported row",
    [3, 8, 12, 90],
    5,
    2.5,
    1,
    "Keep your chest on the pad.",
    [],
    pair
  ),
  ex(
    "lying-curl",
    "Lying leg curl",
    [2, 10, 15, 60],
    10,
    5,
    1,
    "Keep your hips down."
  ),
  ex(
    "side-rotation",
    "Side-lying rotation",
    [2, 12, 15, 60],
    1,
    1,
    2,
    "Top elbow bent at your ribs. Very light.",
    [],
    side
  ),
  ex(
    "bird-dog",
    "Bird dog",
    [2, 6, 8, 60],
    null,
    0,
    2,
    "Slide one leg back without your back moving.",
    [],
    side
  ),
  ex(
    "high-box-squat",
    "Higher box squat",
    [3, 8, 12, 90],
    0,
    2.5,
    2,
    "Same movement, higher box.",
    [],
    added
  ),
  ex(
    "wall-push-up",
    "Wall push-up",
    [3, 8, 12, 60],
    null,
    0,
    2,
    "Straight line from head to heels."
  ),
  ex(
    "straight-pulldown",
    "Straight-arm pulldown",
    [3, 8, 12, 90],
    7.5,
    2.5,
    2,
    "Start with your hands at shoulder height."
  ),
  ex(
    "reverse-pec-deck",
    "Reverse pec deck",
    [2, 12, 15, 60],
    5,
    2.5,
    2,
    "Stop when your arms are in line with your body."
  ),
  ex(
    "heel-slide",
    "Heel slides",
    [2, 8, 10, 60],
    null,
    0,
    2,
    "Slow, with your lower back still.",
    [],
    side
  ),
  ex(
    "cable-curl",
    "Cable curl",
    [2, 10, 15, 60],
    5,
    2.5,
    2,
    "Elbows stay at your ribs."
  ),
  ex(
    "cable-lateral",
    "Cable lateral raise",
    [2, 12, 15, 60],
    1,
    1,
    2,
    "Stop below shoulder height.",
    [],
    side
  ),
]

export const SESSIONS = {
  A: [
    "leg-press",
    "db-press",
    "cable-row",
    "leg-curl",
    "ext-rotation",
    "pallof",
  ],
  B: [
    "box-squat",
    "push-up",
    "pulldown",
    "glute-bridge",
    "rear-delt",
    "dead-bug",
  ],
} as const

/** Optional finishers start with the week 3 step up. */
export const FINISHERS = {
  A: ["curl", "pushdown"],
  B: ["lateral-raise", "calf-raise"],
} as const

/** Warm-up and cool-down minutes around the lifting and cardio. */
export const OTHER_TIME = 7

export const BLOCK_START = "2026-12-21"

export const custom = (name: string): Exercise =>
  ex(
    "my-" + name.trim().toLowerCase().replace(/\s+/g, "-"),
    name.trim(),
    [2, 8, 12, 60],
    5,
    2.5,
    2,
    ""
  )

export const find = (id: string, name?: string): Exercise =>
  EXERCISES.find((e) => e.id === id) ?? {
    ...custom(name ?? id.replace(/^my-/, "").replace(/-/g, " ")),
    id,
  }

export type Kind = "dumbbell" | "cable" | "machine" | "body"
const KINDS: [Kind, string[]][] = [
  [
    "cable",
    [
      "cable-row",
      "ext-rotation",
      "pallof",
      "pulldown",
      "rear-delt",
      "pushdown",
      "one-arm-row",
      "straight-pulldown",
      "cable-curl",
      "cable-lateral",
    ],
  ],
  [
    "machine",
    [
      "leg-press",
      "leg-curl",
      "leg-extension",
      "machine-press",
      "lying-curl",
      "reverse-pec-deck",
    ],
  ],
  [
    "body",
    [
      "box-squat",
      "high-box-squat",
      "push-up",
      "wall-push-up",
      "glute-bridge",
      "dead-bug",
      "bird-dog",
      "heel-slide",
      "calf-raise",
    ],
  ],
]
export const kind = (id: string): Kind =>
  KINDS.find(([, ids]) => ids.includes(id))?.[0] ?? "dumbbell"

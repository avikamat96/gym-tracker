import { useEffect, useState } from "react"

import { phone } from "./phone"
import { BLOCK_START, find, FINISHERS, SESSIONS, type Exercise } from "./plan"

export type Letter = "A" | "B"
export type Own = Partial<Pick<Exercise, "lo" | "hi" | "rest" | "step">>
/** One exercise inside a workout preset. Anything not set follows the approved plan. */
export type Slot = Own & {
  id: string
  name: string
  from?: string
  sets?: number
  /** A weight the user typed in, used until they next train this exercise. */
  w?: number | null
  wAt?: number
  /** Optional extras that only start with the week 3 step up. */
  finisher?: boolean
}
export type Preset = {
  id: string
  name: string
  letter: Letter | null
  slots: Slot[]
}
/** What a day holds: the next session in A-B order, rest, or one preset. */
export type Choice = { t: string; easy?: boolean }
export type SetLog = { w: number | null; r: number; done: boolean }
export type Entry = {
  id: string
  name: string
  from?: string
  /** Changes the user made to this exercise in their own plan. */
  own?: Own
  sets: SetLog[]
  left?: string
  skipped?: boolean
}
export type Workout = {
  id: string
  letter: Letter | null
  preset?: string
  name: string
  light: boolean
  start: number
  end?: number
  pausedAt?: number
  pausedMs: number
  at: number
  sel: number
  restEnd?: number
  restLen?: number
  items: Entry[]
  cardio?: number
  pain?: string
}
export type Body = { date: string; kg?: number; waist?: number; belly?: number }
/** Steps and food for one day. `typed` is a calorie total the user entered. */
export type Daily = { steps?: number; kcal?: number; typed?: number }
export type Data = {
  v: 1
  history: Workout[]
  active: Workout | null
  body: Body[]
  doctor: boolean
  /** Presets the user edited or made. Untouched ones come from the plan. */
  presets: Preset[]
  /** Monday to Sunday. */
  week: Choice[]
  /** Changes for a single date. */
  dates: Record<string, Choice>
  daily: Record<string, Daily>
}
export type Mode = "plan" | "easy" | "short" | "empty"

const KEY = "gym-tracker"
const DAY = 864e5
export const isDemo = new URLSearchParams(location.search).has("demo")

export const dateKey = (t: number = Date.now()) => {
  const d = new Date(t)
  const two = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** A fresh id for a workout the user makes. */
export const newId = () => `w${Date.now()}`

/** Midnight on the Monday of that week. */
export const weekStart = (t: number = Date.now()) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

export const doneSets = (e: Entry) => e.sets.filter((s) => s.done)
export const setText = (s: SetLog) => (s.w ? `${s.w} x ${s.r}` : `${s.r} reps`)

export const volume = (w: Workout) =>
  w.items.reduce((total, e) => {
    const x = find(e.id, e.name)
    const both = x.side || x.pair ? 2 : 1
    return total + doneSets(e).reduce((a, s) => a + (s.w ?? 0) * s.r * both, 0)
  }, 0)

export const elapsed = (w: Workout, now = Date.now()) =>
  (w.end ?? w.pausedAt ?? now) - w.start - w.pausedMs

export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Finished entries for one exercise, newest first. */
export const past = (d: Data, id: string) =>
  d.history.flatMap((w) =>
    w.items
      .filter((e) => e.id === id && doneSets(e).length)
      .map((e) => ({ w, e }))
  )

const original = (letter: Letter): Preset => ({
  id: letter,
  letter,
  name: `Session ${letter}`,
  slots: [
    ...SESSIONS[letter].map((id) => ({ id, name: find(id).name })),
    ...FINISHERS[letter].map((id) => ({
      id,
      name: find(id).name,
      finisher: true,
    })),
  ],
})

export const presets = (d: Data): Preset[] => [
  ...(["A", "B"] as const).map(
    (l) => d.presets.find((p) => p.id === l) ?? original(l)
  ),
  ...d.presets.filter((p) => !p.letter),
]
export const preset = (d: Data, id?: string) =>
  presets(d).find((p) => p.id === id)

/** The preset as something that can be changed, inside a draft of the data. */
export const draft = (d: Data, id: string): Preset => {
  const mine = d.presets.find((p) => p.id === id)
  if (mine) return mine
  const copy = original(id as Letter)
  d.presets.push(copy)
  return copy
}

/** Use another exercise from now on, in every preset that has this one. */
export const swapAlways = (
  d: Data,
  from: string,
  to: { id: string; name: string }
) => {
  for (const p of presets(d))
    p.slots.forEach((s, i) => {
      if ((s.from ?? s.id) !== from) return
      draft(d, p.id).slots[i] = {
        id: to.id,
        name: to.name,
        sets: s.sets,
        finisher: s.finisher,
        from: to.id === from ? undefined : from,
      }
    })
}

/** Calories eaten. A total the user typed wins over a shared one. */
export const eaten = (x?: Daily) => x?.typed ?? x?.kcal

/** Averages over the seven full days before today, using only days with a number. */
export const weekAverage = (d: Data) => {
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = new Date()
    t.setHours(12, 0, 0, 0)
    t.setDate(t.getDate() - 1 - i)
    return d.daily[dateKey(t.getTime())]
  })
  const mean = (list: (number | undefined)[]) => {
    const n = list.filter((x) => x !== undefined)
    return n.length
      ? {
          n: n.length,
          value: Math.round(n.reduce((a, b) => a + b, 0) / n.length),
        }
      : null
  }
  return { steps: mean(days.map((x) => x?.steps)), kcal: mean(days.map(eaten)) }
}

export const choice = (d: Data, key: string): Choice => {
  const day = (new Date(key + "T12:00").getDay() + 6) % 7
  // The usual week only counts once the programme has started.
  const c =
    d.dates[key] ?? (!isDemo && key < BLOCK_START ? { t: "rest" } : d.week[day])
  return c.t === "next" || c.t === "rest" || preset(d, c.t) ? c : { t: "next" }
}

/** The exercise with the user's own changes applied. */
export const spec = (e: { id: string; name: string; own?: Own }): Exercise => ({
  ...find(e.id, e.name),
  ...e.own,
})

/** Lifting time in minutes, with a little for moving between machines. */
export const liftTime = (items: Entry[]) =>
  Math.round(
    items.reduce((t, e) => {
      const x = spec(e)
      return t + 40 + e.sets.length * (x.rest + (x.side ? 90 : 45))
    }, 0) / 60
  )

export const status = (d: Data) => {
  const week = weekStart()
  const count = d.history.filter((w) => w.start >= week).length
  const letter: Letter =
    d.history.find((w) => w.letter)?.letter === "A" ? "B" : "A"
  const block = weekStart(new Date(BLOCK_START + "T00:00").getTime())
  const weekNo = Math.round((week - block) / DAY / 7) + 1
  return {
    letter,
    count,
    weekNo,
    light: count >= 2,
    /** The week 3 step up: third sets, finishers and heavier weights. */
    full: isDemo || (d.doctor && weekNo >= 3 && d.history.length >= 4),
  }
}

/** Workouts ahead by date, with A and B taking turns. Skips today once trained. */
export const planned = (d: Data) => {
  const out: Record<string, Preset & { easy?: boolean }> = {}
  let { letter } = status(d)
  const day = new Date()
  day.setHours(12, 0, 0, 0)
  for (let i = 0; i < 120; i++, day.setDate(day.getDate() + 1)) {
    const key = dateKey(day.getTime())
    const c = choice(d, key)
    if (c.t === "rest") continue
    if (!i && d.history.some((w) => dateKey(w.start) === key)) continue
    const p = preset(d, c.t === "next" ? letter : c.t)!
    if (p.letter) letter = p.letter === "A" ? "B" : "A"
    out[key] = { ...p, easy: c.easy }
  }
  return out
}

/** Last result, plus the next weight by the approved progression rules. */
export const suggest = (d: Data, x: Exercise, full: boolean) => {
  const all = past(d, x.id)
  const last = all[0]?.e
  const w = last ? doneSets(last).at(-1)!.w : x.start
  const good = all.filter((p) => !p.w.light).slice(0, x.need)
  const up =
    full &&
    w !== null &&
    good.length === x.need &&
    good.every(
      (p) =>
        (p.e.left === "2-3" || p.e.left === "4+") &&
        p.w.pain !== "3+" &&
        p.e.sets.every((s) => s.done && s.r >= x.hi && s.w === w)
    )
  return { last, up, w: up ? Math.round((w! + x.step) * 10) / 10 : w }
}

export const entry = (
  d: Data,
  slot: Slot,
  o: { light: boolean; full: boolean }
): Entry => {
  const own: Own = {}
  for (const k of ["lo", "hi", "rest", "step"] as const)
    if (slot[k] !== undefined) own[k] = slot[k]
  const x = spec({ ...slot, own })
  const full = o.full && !o.light
  const s = suggest(d, x, full)
  const old = s.last ? doneSets(s.last) : []
  const typed =
    slot.w !== undefined && (past(d, slot.id)[0]?.w.start ?? 0) < slot.wAt!
  const usual = slot.sets ?? (full ? x.sets : 2)
  return {
    id: slot.id,
    name: x.name,
    from: slot.from,
    own,
    sets: Array.from(
      { length: o.light ? Math.min(2, usual) : usual },
      (_, i) => {
        const was = old[i] ?? old.at(-1)
        const fresh = typed || s.up || !was
        return {
          w: typed ? slot.w! : fresh ? s.w : was.w,
          r: fresh ? x.lo : Math.min(Math.max(was.r, x.lo), x.hi),
          done: false,
        }
      }
    ),
  }
}

export const build = (d: Data, id: string | null, mode: Mode): Workout => {
  const st = status(d)
  const p = mode === "empty" ? undefined : preset(d, id ?? undefined)
  const light = mode === "easy" || (mode === "plan" && st.light)
  let slots = p?.slots ?? []
  if (mode !== "plan" || !st.full || light)
    slots = slots.filter((s) => !s.finisher)
  if (mode === "short") slots = slots.slice(0, 3)
  return {
    id: String(Date.now()),
    letter: p?.letter ?? null,
    preset: p?.id,
    name: p?.name ?? "My workout",
    light,
    start: Date.now(),
    pausedMs: 0,
    at: 0,
    sel: 0,
    items: slots.map((s) => entry(d, s, { light, full: st.full })),
  }
}

/** Move to the next unfinished exercise. Returns false when none is left. */
export const moveOn = (w: Workout) => {
  const open = (e: Entry) => !e.left && !e.skipped
  const later = w.items.findIndex((e, i) => i > w.at && open(e))
  const to = later >= 0 ? later : w.items.findIndex(open)
  if (to < 0) return false
  w.at = to
  w.sel = Math.max(
    0,
    w.items[to].sets.findIndex((s) => !s.done)
  )
  return true
}

const empty: Data = {
  v: 1,
  history: [],
  active: null,
  body: [],
  doctor: false,
  presets: [],
  week: ["next", "rest", "next", "rest", "next", "rest", "rest"].map((t) => ({
    t,
  })),
  dates: {},
  daily: {},
}

const isList = Array.isArray
const isObject = (x: unknown) =>
  typeof x === "object" && x !== null && !isList(x)
const isWorkout = (w: Workout) =>
  Number.isFinite(w?.start) &&
  typeof w.name === "string" &&
  isList(w.items) &&
  w.items.every(
    (e) =>
      typeof e?.id === "string" &&
      typeof e.name === "string" &&
      isList(e.sets) &&
      e.sets.every((s) => Number.isFinite(s?.r))
  )

/** Reads saved data or a backup. Returns null when it is not ours or is damaged. */
export const parse = (text: string | null): Data | null => {
  try {
    const d = JSON.parse(text || "null")
    if (d?.v !== 1 || !isList(d.history) || !d.history.every(isWorkout))
      return null
    const { swaps, ...rest } = d
    const all: Data = { ...structuredClone(empty), ...rest }
    if (
      (all.active && !isWorkout(all.active)) ||
      !isList(all.body) ||
      !isList(all.presets) ||
      !all.presets.every((p) => typeof p?.id === "string" && isList(p.slots)) ||
      !isList(all.week) ||
      all.week.length !== 7 ||
      !all.week.every((c) => typeof c?.t === "string") ||
      !isObject(all.dates) ||
      !isObject(all.daily) ||
      !Object.values(all.daily).every(isObject)
    )
      return null
    // Swaps were kept separately before presets could be edited.
    for (const [from, to] of Object.entries(swaps ?? {}))
      swapAlways(all, from, to as { id: string; name: string })
    return all
  } catch {
    return null
  }
}

const load = (): Data => {
  if (isDemo) return demo()
  if (phone) {
    const saved = parse(phone.load())
    if (saved) {
      phone.keep()
      return saved
    }
    return parse(phone.loadBefore()) ?? empty
  }
  try {
    return parse(localStorage.getItem(KEY)) ?? empty
  } catch {
    // Storage is blocked, so start empty.
    return empty
  }
}

const save = (data: Data) => {
  if (isDemo) return true
  if (phone) return phone.store(JSON.stringify(data))
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function useData(onFail: () => void) {
  const [data, setData] = useState(load)
  useEffect(() => {
    if (!save(data)) onFail()
  }, [data, onFail])
  return { data, setData }
}

/** Sample workouts for viewing the screens with ?demo in the address. Never saved. */
function demo(): Data {
  const base = weekStart()
  const days = [
    -35, -33, -31, -28, -26, -24, -21, -19, -17, -14, -12, -10, -7, -5, -3, 0,
  ]
  const history = days.map((n, i): Workout => {
    const letter: Letter = i % 2 ? "B" : "A"
    const start = base + n * DAY + 11 * 36e5
    const week = Math.floor(i / 3)
    return {
      id: "demo-" + i,
      letter,
      name: `Session ${letter}`,
      light: i % 3 === 2,
      start,
      end: start + (50 + (i % 4) * 4) * 6e4,
      pausedMs: 0,
      at: 0,
      sel: 0,
      cardio: 15,
      pain: "none",
      items: SESSIONS[letter].map((id) => {
        const x = find(id)
        const ups = x.need === 1 ? week + 4 : Math.floor(week / 2) + 2
        const w = x.start === null ? null : x.start + x.step * ups
        const sets = Array.from({ length: i > 5 ? x.sets : 2 }, (_, j) => ({
          w,
          r: Math.max(x.lo, x.hi - (x.need === 1 ? 0 : 1 + j)),
          done: true,
        }))
        return { id, name: x.name, left: "2-3", sets }
      }),
    }
  })
  return {
    ...empty,
    history: history.filter((w) => w.end! < Date.now()).reverse(),
    daily: Object.fromEntries(
      Array.from({ length: 40 }, (_, i) => [
        dateKey(Date.now() - i * DAY),
        {
          steps: i ? 5200 + ((i * 1873) % 4600) : 3140,
          kcal: i ? 1850 + ((i * 367) % 620) : 820,
        },
      ])
    ),
    body: [
      { date: dateKey(base - 35 * DAY), kg: 75, waist: 85, belly: 90 },
      { date: dateKey(base - 7 * DAY), kg: 74.2, waist: 84, belly: 89 },
    ],
  }
}

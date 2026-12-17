import { useState, type FormEvent } from "react"
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { EXERCISES, find } from "@/lib/plan"
import { phone, type HealthNews } from "@/lib/phone"
import { backUp, shareData } from "@/lib/share"
import {
  build,
  dateKey,
  doneSets,
  eaten,
  parse,
  weekAverage,
  elapsed,
  past,
  planned,
  presets,
  setText,
  spec,
  status,
  volume,
  weekStart,
  type Body,
  type Data,
  type Workout,
} from "@/lib/store"
import { FoodPanel, HealthPanel } from "./HealthPanels"

export type ProgressView = "progress" | "lifts" | "lift"

const at = (key: string) => new Date(key + "T12:00")
const longDay = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
const shortDay = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
const count = (d: Data | null) =>
  `${d?.history.length ?? 0} ${d?.history.length === 1 ? "workout" : "workouts"}`
const minutes = (w: Workout) => Math.round(elapsed(w) / 6e4)
const kilos = (n: number) => `${Math.round(n).toLocaleString("en-GB")} kg`
const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring"

/** How one exercise has gone. Light days stay out, so they never look like a decline. */
const trend = (data: Data, id: string) => {
  const every = past(data, id).reverse()
  const normal = every.filter((p) => !p.w.light)
  const runs = normal.length ? normal : every
  const sets = runs.flatMap((p) => doneSets(p.e))
  const weighted = sets.some((s) => s.w)
  const points = runs.map((p) =>
    Math.max(...doneSets(p.e).map((s) => (weighted ? (s.w ?? 0) : s.r)))
  )
  return {
    every,
    runs,
    points,
    unit: weighted ? "kg" : "reps",
    now: points.at(-1),
    gain: points.length
      ? Math.round((points.at(-1)! - points[0]) * 10) / 10
      : 0,
    best: [...sets].sort((a, b) => (b.w ?? 0) - (a.w ?? 0) || b.r - a.r)[0],
  }
}

function Line({
  points,
  width,
  height,
  stroke,
}: {
  points: number[]
  width: number
  height: number
  stroke: number
}) {
  const lo = Math.min(...points)
  const hi = Math.max(...points)
  const pad = stroke + 2
  const end = points.length - 1
  const xy = points.map((n, i) => [
    end ? pad + (i * (width - 2 * pad)) / end : width - pad,
    hi === lo
      ? height / 2
      : height - pad - ((n - lo) / (hi - lo)) * (height - 2 * pad),
  ])
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block w-full"
      aria-hidden="true"
    >
      <polyline
        points={xy.join(" ")}
        fill="none"
        stroke="var(--hot)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={xy[end][0]}
        cy={xy[end][1]}
        r={stroke + 1}
        fill="var(--hot)"
      />
    </svg>
  )
}

const Back = ({ to }: { to: string }) => (
  <Button
    variant="ghost"
    className="-ml-3 h-12 rounded-full px-3 text-base font-semibold"
    onClick={() => history.back()}
  >
    <ArrowLeft data-icon="inline-start" />
    {to}
  </Button>
)

/** Screen 1: the month, and what happened or is planned on the chosen day. */
function Calendar({
  data,
  day,
  setDay,
  onExercise,
  onBody,
  onHealth,
  onFood,
  linked,
  restore,
}: {
  data: Data
  day: string
  setDay: (key: string) => void
  onExercise: (id?: string) => void
  onBody: () => void
  onHealth: () => void
  onFood: (day: string) => void
  linked: boolean
  restore: (d: Data) => void
}) {
  const [backup, setBackup] = useState<Data | null>(null)
  const [month, setMonth] = useState(() => {
    const d = at(day)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const year = month.getFullYear()
  const index = month.getMonth()
  const blanks = (month.getDay() + 6) % 7
  const days = Array.from(
    { length: new Date(year, index + 1, 0).getDate() },
    (_, i) => dateKey(new Date(year, index, i + 1, 12).getTime())
  )
  const today = dateKey()
  const plan = planned(data)
  const workouts = (key: string) =>
    data.history.filter((w) => dateKey(w.start) === key)
  const inMonth = data.history.filter((w) => {
    const d = new Date(w.start)
    return d.getFullYear() === year && d.getMonth() === index
  })
  const week = data.history.filter((w) => w.start >= weekStart()).length
  const thisMonth = days.includes(today)

  const daily = data.daily[day]
  const mean = weekAverage(data)
  const average = [
    mean.steps && `${mean.steps.value.toLocaleString("en-GB")} steps`,
    mean.kcal && `${mean.kcal.value.toLocaleString("en-GB")} kcal`,
  ]
    .filter(Boolean)
    .join(", ")

  const done = workouts(day)
  const next = plan[day]
  const last = (k: "kg" | "waist" | "belly") =>
    data.body.findLast((b) => b[k])?.[k]
  const body = [
    last("kg") && `${last("kg")} kg`,
    last("waist") && `waist ${last("waist")} cm`,
    last("belly") && `belly ${last("belly")} cm`,
  ].filter(Boolean)

  const row = (key: string, id: string, name: string, text: string) => (
    <li key={key}>
      <button
        onClick={() => onExercise(id)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-xl py-2 text-left text-base ${focus}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{name}</span>
          <span className="block text-muted-foreground">{text}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
      </button>
    </li>
  )

  return (
    <>
      <div className="flex min-h-12 items-center justify-between">
        <h1 className="display text-[2.25rem]">
          {month.toLocaleDateString("en-GB", {
            month: "long",
            year: year === new Date().getFullYear() ? undefined : "numeric",
          })}
        </h1>
        <div className="-mr-2 flex">
          {[
            [-1, "Previous month", ChevronLeft] as const,
            [1, "Next month", ChevronRight] as const,
          ].map(([by, label, Icon]) => (
            <Button
              key={label}
              variant="ghost"
              className="size-12 rounded-full"
              aria-label={label}
              onClick={() => setMonth(new Date(year, index + by, 1))}
            >
              <Icon className="size-6" />
            </Button>
          ))}
        </div>
      </div>
      <p className="text-base text-muted-foreground">
        {inMonth.length
          ? `${inMonth.length} ${inMonth.length === 1 ? "workout" : "workouts"}, ${kilos(inMonth.reduce((t, w) => t + volume(w), 0))} lifted`
          : "No workouts yet"}
        {thisMonth && data.history.length > 0 && `. ${week} of 3 this week`}
      </p>

      <div className="md:grid md:grid-cols-2 md:gap-12">
        <div className="mt-4 grid grid-cols-7 content-start gap-y-1 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d} className="pb-1 text-sm text-muted-foreground">
              {d}
            </span>
          ))}
          {days.map((key, i) => {
            const trained = workouts(key).length > 0
            const state = trained
              ? "bg-hot text-on-hot font-bold"
              : plan[key]
                ? "inset-ring-2 inset-ring-hot font-semibold"
                : key === today
                  ? "font-bold underline decoration-2 underline-offset-4"
                  : ""
            return (
              <button
                key={key}
                style={i ? undefined : { gridColumnStart: blanks + 1 }}
                onClick={() => setDay(key)}
                aria-pressed={key === day}
                aria-label={`${longDay(at(key))}${key === today ? ", today" : ""}${trained ? ", trained" : plan[key] ? ", workout planned" : ""}`}
                className={`grid h-12 place-items-center rounded-2xl ${focus} ${key === day ? "bg-foreground/12" : ""}`}
              >
                <span
                  className={`grid size-9.5 place-items-center rounded-full text-base tabular-nums ${state}`}
                >
                  {i + 1}
                </span>
              </button>
            )
          })}
        </div>

        <div>
          <section className="mt-5 border-t pt-5 md:mt-4 md:border-0 md:pt-0">
            <h2 className="text-xl font-bold tracking-tight">
              {longDay(at(day))}
            </h2>
            {day <= today && (
              <div className="mt-3 mb-4 grid grid-cols-2 gap-2.5">
                {(
                  [
                    [
                      "Steps",
                      daily?.steps?.toLocaleString("en-GB"),
                      onHealth,
                      phone ? "Connect" : "Phone app only",
                    ],
                    [
                      "Calories eaten",
                      eaten(daily)?.toLocaleString("en-GB"),
                      () => onFood(day),
                      "Add",
                    ],
                  ] as const
                ).map(([name, value, act, blank]) => (
                  <button
                    key={name}
                    onClick={act}
                    className={`rounded-3xl bg-card px-4 py-3 text-left shadow-card ${focus}`}
                  >
                    <span className="block text-base text-muted-foreground">
                      {name}
                    </span>
                    <span
                      className={
                        value
                          ? "block text-2xl font-bold tracking-tight tabular-nums"
                          : "block text-lg font-semibold text-hot-text"
                      }
                    >
                      {value ??
                        (name === "Steps" && linked ? "None yet" : blank)}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {done.length ? (
              done.map((w) => (
                <div key={w.id}>
                  <p className="text-base text-muted-foreground">
                    {w.name}
                    {w.light && ", light"}, {minutes(w)} min
                    {w.cardio ? `, ${w.cardio} min cardio` : ""}
                  </p>
                  <ul className="mt-1 divide-y">
                    {w.items.map((e, i) =>
                      row(
                        w.id + i,
                        e.id,
                        e.name,
                        doneSets(e).map(setText).join(", ") || "Not done"
                      )
                    )}
                  </ul>
                </div>
              ))
            ) : next ? (
              <>
                <p className="text-base text-muted-foreground">
                  {next.name}, planned
                </p>
                <ul className="mt-1 divide-y">
                  {build(data, next.id, next.easy ? "easy" : "plan").items.map(
                    (e, i) => {
                      const x = spec(e)
                      return row(
                        day + i,
                        e.id,
                        e.name,
                        `${e.sets.length} sets of ${x.lo}-${x.hi}`
                      )
                    }
                  )}
                </ul>
              </>
            ) : (
              <p className="pb-4 text-base text-muted-foreground">
                {day < today ? "No workout" : "Rest day"}
              </p>
            )}
          </section>
          {(
            [
              ["All my lifts", "", () => onExercise()],
              [
                "Steps and food",
                average || (linked ? "" : "Not connected"),
                onHealth,
              ],
              ["Body", body.join(", ") || "Add weight or waist", onBody],
              ...(data.history.length || Object.keys(data.daily).length
                ? [["Share with Claude", "", () => shareData(data)] as const]
                : []),
              ["Back up", "Save a copy of everything", () => backUp(data)],
              [
                "Restore",
                "Open a backup",
                () => document.getElementById("backup-file")?.click(),
              ],
            ] as const
          ).map(([name, text, act]) => (
            <button
              key={name}
              onClick={act}
              className={`flex min-h-15 w-full items-center gap-3 border-t text-left text-base ${focus}`}
            >
              <span className="font-semibold">{name}</span>
              <span className="min-w-0 flex-1 text-right text-muted-foreground">
                {text}
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </button>
          ))}
          <input
            id="backup-file"
            type="file"
            hidden
            aria-label="Backup file"
            onChange={async (e) => {
              const chosen = e.target.files?.[0]
              e.target.value = ""
              if (!chosen) return
              const found = parse(await chosen.text().catch(() => ""))
              if (found) setBackup(found)
              else toast.error("That file is not a gym tracker backup.")
            }}
          />
          <AlertDialog
            open={!!backup}
            onOpenChange={(o) => !o && setBackup(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-xl font-bold">
                  Replace everything in this app?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-base">
                  {`The backup has ${count(backup)}. This app has ${count(data)}, which will be replaced.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-13 rounded-full text-base">
                  Keep mine
                </AlertDialogCancel>
                <AlertDialogAction
                  className="h-13 rounded-full text-base"
                  onClick={() => {
                    if (backup) restore(backup)
                    toast.success("Backup restored")
                  }}
                >
                  Replace
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </>
  )
}

/** Screen 2: every lift, its line and its latest weight. */
function Lifts({
  data,
  from,
  onLift,
}: {
  data: Data
  from?: string
  onLift: (id: string) => void
}) {
  const names = new Map<string, string>()
  for (const w of data.history)
    for (const e of w.items)
      if (doneSets(e).length && !names.has(e.id)) names.set(e.id, e.name)
  const trained = names.size
  for (const p of presets(data))
    for (const s of p.slots)
      if (!s.finisher && !names.has(s.id)) names.set(s.id, s.name)
  if (from && !names.has(from)) names.set(from, find(from).name)

  const order = (i: string) => EXERCISES.findIndex((e) => e.id === i) + 1 || 99
  // The exercise tapped in the calendar comes first, then the ones with results.
  const rows = [...names]
    .map(([id, name]) => ({ id, name, ...trend(data, id) }))
    .sort(
      (a, b) =>
        Number(b.id === from) - Number(a.id === from) ||
        Number(!a.points.length) - Number(!b.points.length) ||
        order(a.id) - order(b.id)
    )
  const up = rows.filter((r) => r.gain > 0).length

  return (
    <>
      <Back to="Calendar" />
      <h1 className="display mt-1 text-[2.25rem]">My lifts</h1>
      <p className="text-base text-muted-foreground">
        {!trained
          ? "Each lift gets its own line as you train"
          : up
            ? `${up} of ${trained} going up`
            : "Train each lift twice to see its line"}
      </p>
      <ul className="mt-3 divide-y md:grid md:grid-cols-2 md:gap-x-12">
        {rows.map((r) => (
          <li key={r.id}>
            <button
              onClick={() => onLift(r.id)}
              className={`-mx-3 grid min-h-17 w-[calc(100%+1.5rem)] grid-cols-[minmax(0,1fr)_4rem_5.25rem] items-center gap-3 rounded-2xl px-3 text-left ${focus} ${r.id === from ? "bg-foreground/8" : ""}`}
            >
              <span className="text-base leading-snug font-semibold">
                {r.name}
              </span>
              {r.points.length ? (
                <Line points={r.points} width={64} height={34} stroke={2.5} />
              ) : (
                <span className="h-0.5 rounded-full bg-track" />
              )}
              <span
                className={`text-right ${r.points.length ? "text-lg font-bold tabular-nums" : "text-base text-muted-foreground"}`}
              >
                {r.points.length ? `${r.now} ${r.unit}` : "New"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Screen 3: one lift, as large as it gets. */
function Lift({ data, id }: { data: Data; id: string }) {
  const t = trend(data, id)
  const name = past(data, id)[0]?.e.name
  const slot = presets(data)
    .flatMap((p) => p.slots)
    .find((s) => s.id === id)
  const x = find(id, name ?? slot?.name)
  const { full } = status(data)
  const soon = Object.entries(planned(data)).find(([, p]) =>
    p.slots.some((s) => s.id === id && (full || !s.finisher))
  )?.[0]
  const first = t.runs[0]

  return (
    <>
      <Back to="My lifts" />
      <div className="md:grid md:grid-cols-2 md:gap-12">
        <div>
          <h1 className="mt-2 text-xl font-semibold text-muted-foreground">
            {x.name}
          </h1>
          <p className="display text-[4.75rem] tabular-nums">
            {t.points.length ? `${t.now} ${t.unit}` : "New"}
          </p>
          <p className="mt-2 text-lg font-semibold text-hot-text">
            {!t.points.length
              ? soon
                ? `First time ${longDay(at(soon))}`
                : "Not in your plan yet"
              : t.gain > 0
                ? `${t.gain} ${t.unit} more than at the start`
                : t.points.length > 1
                  ? t.gain < 0
                    ? `Started at ${t.points[0]} ${t.unit}`
                    : "Same as at the start"
                  : "This is your starting point"}
          </p>
          {t.points.length > 0 && (
            <div
              className="mt-8"
              role="img"
              aria-label={`From ${t.points[0]} to ${t.now} ${t.unit}`}
            >
              <Line points={t.points} width={340} height={190} stroke={6} />
              <div className="mt-2 flex justify-between text-base text-muted-foreground">
                <span>{shortDay(first.w.start)}</span>
                {t.points.length > 1 && (
                  <span>{shortDay(t.runs.at(-1)!.w.start)}</span>
                )}
              </div>
            </div>
          )}
        </div>
        {t.points.length > 0 && (
          <div>
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t pt-5 md:mt-2 md:border-0">
              {[
                ["Best set", setText(t.best)],
                ["Times trained", String(t.every.length)],
                ["Started at", `${t.points[0]} ${t.unit}`],
                [
                  "Next time",
                  soon ? shortDay(at(soon).getTime()) : "Not planned",
                ],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-base text-muted-foreground">{k}</dt>
                  <dd className="text-2xl font-bold tracking-tight">{v}</dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-7 text-xl font-bold tracking-tight">
              Last workouts
            </h2>
            <ul className="mt-1 divide-y">
              {t.every
                .slice(-5)
                .reverse()
                .map(({ w, e }, i) => (
                  <li
                    key={w.id + i}
                    className="flex min-h-13 items-center justify-between gap-4 py-2 text-base"
                  >
                    <span className="shrink-0 text-muted-foreground">
                      {shortDay(w.start)}
                      {w.light && ", light"}
                    </span>
                    <span className="text-right font-semibold">
                      {doneSets(e).map(setText).join(", ")}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </>
  )
}

export function Progress({
  view,
  go,
  data,
  addBody,
  restore,
  edit,
  health,
}: {
  view: ProgressView
  go: (v: ProgressView) => void
  data: Data
  addBody: (b: Body) => void
  edit: (f: (d: Data) => void) => void
  health: HealthNews | null
  restore: (d: Data) => void
}) {
  // Today if something is on, then the latest workout, then the next planned one.
  const [day, setDay] = useState(() => {
    const today = dateKey()
    const plan = planned(data)
    const latest = data.history[0] && dateKey(data.history[0].start)
    return plan[today] || data.daily[today]
      ? today
      : (latest ?? Object.keys(plan)[0] ?? today)
  })
  const [from, setFrom] = useState<string>()
  const [lift, setLift] = useState("leg-press")
  const [adding, setAdding] = useState(false)
  const [panel, setPanel] = useState(false)
  const [food, setFood] = useState<string | null>(null)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const b: Body = { date: dateKey() }
    for (const k of ["kg", "waist", "belly"] as const) {
      const n = parseFloat(String(form.get(k)).replace(",", "."))
      if (n > 0) b[k] = n
    }
    if (Object.keys(b).length < 2)
      return void toast("Enter at least one number.")
    addBody(b)
    setAdding(false)
  }

  return (
    <main className="mx-auto max-w-lg px-5 pt-4 pb-28 md:max-w-4xl">
      {view === "progress" ? (
        <Calendar
          data={data}
          day={day}
          setDay={setDay}
          onExercise={(id) => {
            setFrom(id)
            go("lifts")
          }}
          onBody={() => setAdding(true)}
          onHealth={() => setPanel(true)}
          onFood={setFood}
          linked={!!health?.steps}
          restore={restore}
        />
      ) : view === "lifts" ? (
        <Lifts
          data={data}
          from={from}
          onLift={(id) => {
            setFrom(id)
            setLift(id)
            go("lift")
          }}
        />
      ) : (
        <Lift data={data} id={lift} />
      )}

      <HealthPanel
        open={panel}
        onOpenChange={setPanel}
        data={data}
        health={health}
      />
      <FoodPanel
        day={food}
        onClose={() => setFood(null)}
        data={data}
        edit={edit}
      />
      <Drawer open={adding} onOpenChange={setAdding}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="text-xl font-bold">
              Add measurements
            </DrawerTitle>
            <DrawerDescription className="text-base">
              Fill in only what you measured today.
            </DrawerDescription>
          </DrawerHeader>
          <form
            className="mx-auto grid w-full max-w-md gap-3 px-5 pb-8"
            onSubmit={submit}
          >
            {(
              [
                ["kg", "Weight, kg"],
                ["waist", "Waist, cm"],
                ["belly", "Belly, cm"],
              ] as const
            ).map(([k, text]) => {
              const old = data.body.find((b) => b[k])
              const now = data.body.findLast((b) => b[k])
              return (
                <label key={k} className="text-base font-semibold">
                  {text}
                  {now && (
                    <span className="font-normal text-muted-foreground">
                      {`, last ${now[k]}`}
                      {old !== now && `, started at ${old![k]}`}
                    </span>
                  )}
                  <Input
                    name={k}
                    inputMode="decimal"
                    autoComplete="off"
                    className="mt-1 h-14 rounded-full px-5 text-lg md:text-lg"
                  />
                </label>
              )
            })}
            <Button
              type="submit"
              className="mt-2 h-16 rounded-full text-lg font-bold"
            >
              Save
            </Button>
          </form>
        </DrawerContent>
      </Drawer>
    </main>
  )
}

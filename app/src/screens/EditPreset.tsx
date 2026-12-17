import { useState } from "react"
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react"
import { toast } from "sonner"

import { KindIcon } from "@/components/art"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { find } from "@/lib/plan"
import {
  clock,
  draft,
  entry,
  liftTime,
  newId,
  preset,
  status,
  type Data,
  type Preset,
  type Slot,
} from "@/lib/store"
import { PickExercise } from "./PickExercise"

function Stepper({
  name,
  value,
  text,
  step,
  min,
  max,
  onChange,
}: {
  name: string
  value: number
  text?: string
  step: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  const by = (n: number) =>
    onChange(Math.round(Math.min(max, Math.max(min, value + n)) * 10) / 10)
  const round = "size-12 rounded-full bg-secondary dark:hover:bg-border"
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-base">{name}</span>
      <span className="flex items-center">
        <Button
          variant="ghost"
          className={round}
          aria-label={`Less, ${name}`}
          disabled={value <= min}
          onClick={() => by(-step)}
        >
          <Minus className="size-5" />
        </Button>
        <span
          className="w-18 text-center text-xl font-bold tabular-nums"
          aria-live="polite"
        >
          {text ?? value}
        </span>
        <Button
          variant="ghost"
          className={round}
          aria-label={`More, ${name}`}
          disabled={value >= max}
          onClick={() => by(step)}
        >
          <Plus className="size-5" />
        </Button>
      </span>
    </div>
  )
}

/** Change a workout for good: its name, exercises, order, sets, reps, rest and weight. */
export function EditPreset({
  id,
  data,
  edit,
  onOpen,
  onBack,
}: {
  id: string
  data: Data
  edit: (f: (d: Data) => void) => void
  onOpen: (id: string) => void
  onBack: () => void
}) {
  const [open, setOpen] = useState<number | null>(null)
  const [pick, setPick] = useState<"add" | "swap" | null>(null)
  const p = preset(data, id)
  if (!p) return null

  const st = status(data)
  const edited = data.presets.some((q) => q.id === id)
  const change = (f: (p: Preset) => void) => edit((d) => f(draft(d, id)))
  const set = (i: number, s: Partial<Slot>) =>
    change((q) => {
      Object.assign(q.slots[i], s)
    })
  const move = (i: number, by: number) => {
    change((q) => {
      const [s] = q.slots.splice(i, 1)
      q.slots.splice(i + by, 0, s)
    })
    setOpen(i + by)
  }
  const remove = (i: number) => {
    const gone = p.slots[i]
    change((q) => {
      q.slots.splice(i, 1)
    })
    setOpen(null)
    toast(`${gone.name} removed`, {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () =>
          edit((d) => {
            if (preset(d, id)) draft(d, id).slots.splice(i, 0, gone)
          }),
      },
    })
  }
  const copy = () => {
    const to = newId()
    edit((d) => {
      d.presets.push({
        id: to,
        letter: null,
        name: `${p.name} copy`,
        slots: structuredClone(p.slots),
      })
    })
    onOpen(to)
    toast("Copied. You are now editing the copy.")
  }
  const drop = () => {
    if (!p.letter) onBack()
    else setOpen(null)
    edit((d) => {
      d.presets = d.presets.filter((q) => q.id !== id)
      if (p.letter) return
      // Days that used a deleted workout go back to the next one in order.
      d.week = d.week.map((c) => (c.t === id ? { t: "next" } : c))
      for (const k in d.dates) if (d.dates[k].t === id) delete d.dates[k]
    })
  }

  const entries = p.slots.map((s) =>
    entry(data, s, { light: false, full: st.full })
  )
  const now = entries.filter((_, i) => st.full || !p.slots[i].finisher)
  const chosen = open === null ? undefined : p.slots[open]

  return (
    <main className="mx-auto max-w-lg px-5 pt-3 pb-10">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          className="size-12 rounded-full bg-card shadow-card"
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowLeft className="size-5" />
        </Button>
        <p className="text-base text-muted-foreground">
          Changes save as you make them
        </p>
      </div>

      <Input
        aria-label="Workout name"
        value={p.name}
        maxLength={30}
        onChange={(e) =>
          change((q) => {
            q.name = e.target.value
          })
        }
        onBlur={() =>
          p.name.trim() ||
          change((q) => {
            q.name = q.letter ? `Session ${q.letter}` : "My workout"
          })
        }
        className="display mt-3 -ml-2 h-13 w-[calc(100%+1rem)] rounded-2xl border-transparent bg-transparent px-2 text-[2rem] md:text-[2rem] dark:bg-transparent"
      />
      <p className="text-base text-muted-foreground">
        {now.length} exercises, about {liftTime(now)} min of lifting
      </p>

      <ul className="mt-3 rounded-[2rem] bg-card p-2 shadow-card">
        {!p.slots.length && (
          <li className="px-3 py-6 text-center text-lg">
            Add your first exercise
          </li>
        )}
        {p.slots.map((s, i) => {
          const e = entries[i]
          const x = { ...find(s.id, s.name), ...e.own }
          const w = e.sets[0]?.w ?? null
          const on = open === i
          return (
            <li
              key={`${s.id}-${i}`}
              className={on ? "rounded-3xl bg-muted" : ""}
            >
              <button
                aria-expanded={on}
                onClick={() => setOpen(on ? null : i)}
                className="flex w-full items-center gap-3 rounded-3xl p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-2xl ${on ? "ember" : "bg-secondary"}`}
                >
                  <KindIcon id={s.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg leading-snug font-semibold">
                    {s.name}
                  </span>
                  <span className="block truncate text-base text-muted-foreground">
                    {s.finisher && !st.full
                      ? "Optional, from week 3"
                      : `${e.sets.length} x ${x.lo}-${x.hi}, rest ${clock(x.rest * 1000)}`}
                  </span>
                </span>
                <ChevronDown
                  className={`size-5 text-muted-foreground ${on ? "rotate-180" : ""}`}
                />
              </button>
              {on && (
                <div className="px-3 pb-3">
                  <Stepper
                    name="Sets"
                    value={e.sets.length}
                    step={1}
                    min={1}
                    max={6}
                    onChange={(sets) => set(i, { sets })}
                  />
                  {!st.full && e.sets.length > 2 && (
                    <p className="rounded-2xl border-2 border-hot p-3 text-base">
                      Your plan stays at 2 sets until you are cleared for the
                      week 3 step up.
                    </p>
                  )}
                  <Stepper
                    name={x.side ? "Reps from, each side" : "Reps from"}
                    value={x.lo}
                    step={1}
                    min={1}
                    max={x.hi}
                    onChange={(lo) => set(i, { lo })}
                  />
                  <Stepper
                    name="Reps up to"
                    value={x.hi}
                    step={1}
                    min={x.lo}
                    max={50}
                    onChange={(hi) => set(i, { hi })}
                  />
                  <Stepper
                    name="Rest"
                    value={x.rest}
                    text={clock(x.rest * 1000)}
                    step={15}
                    min={15}
                    max={300}
                    onChange={(rest) => set(i, { rest })}
                  />
                  {w === null ? (
                    <Button
                      variant="ghost"
                      className="h-12 w-full justify-between rounded-full px-0 text-base font-normal"
                      onClick={() =>
                        set(i, {
                          w: x.start ?? 0,
                          wAt: Date.now(),
                          step: x.step || 2.5,
                        })
                      }
                    >
                      No weight
                      <span className="font-semibold text-hot-text">
                        Add weight
                      </span>
                    </Button>
                  ) : (
                    <>
                      <Stepper
                        name={`Next weight, ${x.unit ?? "kg"}`}
                        value={w}
                        step={x.step || 2.5}
                        min={0}
                        max={500}
                        onChange={(n) => set(i, { w: n, wAt: Date.now() })}
                      />
                      <Stepper
                        name="Weight goes up by, kg"
                        value={x.step || 2.5}
                        step={0.5}
                        min={0.5}
                        max={20}
                        onChange={(step) => set(i, { step })}
                      />
                    </>
                  )}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        ["Move up", ArrowUp, () => move(i, -1), i === 0],
                        [
                          "Move down",
                          ArrowDown,
                          () => move(i, 1),
                          i === p.slots.length - 1,
                        ],
                        ["Swap", ArrowLeftRight, () => setPick("swap"), false],
                        ["Remove", Trash2, () => remove(i), false],
                      ] as const
                    ).map(([text, Icon, act, off]) => (
                      <Button
                        key={text}
                        variant="ghost"
                        disabled={off}
                        onClick={act}
                        className="h-12 rounded-full bg-card text-base"
                      >
                        <Icon data-icon="inline-start" />
                        {text}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <Button
        className="mt-4 h-15 w-full rounded-full text-lg font-bold"
        onClick={() => setPick("add")}
      >
        <Plus data-icon="inline-start" />
        Add exercise
      </Button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button
          variant="ghost"
          className="h-13 rounded-full text-base"
          onClick={copy}
        >
          <Copy data-icon="inline-start" />
          Make a copy
        </Button>
        {(edited || !p.letter) && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="h-13 rounded-full text-base">
                {p.letter ? (
                  <Undo2 data-icon="inline-start" />
                ) : (
                  <Trash2 data-icon="inline-start" />
                )}
                {p.letter ? "Use original" : "Delete workout"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-xl font-bold">
                  {p.letter
                    ? `Put Session ${p.letter} back to your original plan?`
                    : `Delete ${p.name}?`}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-base">
                  {p.letter
                    ? "Your changes to this workout go away. Workouts you have logged stay."
                    : "Workouts you have logged stay."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-13 rounded-full text-base">
                  Keep it
                </AlertDialogCancel>
                <AlertDialogAction
                  className="h-13 rounded-full text-base"
                  onClick={drop}
                >
                  {p.letter ? "Use original" : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <PickExercise
        open={pick !== null}
        onOpenChange={(o) => !o && setPick(null)}
        data={data}
        used={p.slots.map((s) => s.id)}
        note="This changes your workout from now on."
        title={
          pick === "swap" && chosen
            ? `Swap ${chosen.name.toLowerCase()}`
            : "Add an exercise"
        }
        first={
          pick === "swap" && chosen
            ? [
                ...(chosen.from ? [chosen.from] : []),
                ...find(chosen.from ?? chosen.id).swaps,
              ].filter((i) => i !== chosen.id)
            : []
        }
        onPick={(to) => {
          if (pick === "add") {
            change((q) => {
              q.slots.push(to)
            })
            setOpen(p.slots.length)
          } else if (open !== null)
            change((q) => {
              const s = q.slots[open]
              const from = s.from ?? s.id
              q.slots[open] = {
                ...to,
                sets: s.sets,
                finisher: s.finisher,
                from: to.id === from ? undefined : from,
              }
            })
        }}
      />
    </main>
  )
}

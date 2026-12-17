import { useState } from "react"
import { ArrowLeftRight, List, Plus } from "lucide-react"
import { toast } from "sonner"

import { KindIcon } from "@/components/art"
import { Button } from "@/components/ui/button"
import { find } from "@/lib/plan"
import {
  clock,
  doneSets,
  elapsed,
  entry,
  preset,
  spec,
  moveOn,
  setText,
  status,
  suggest,
  type Data,
  type Workout,
} from "@/lib/store"
import { Dial } from "./Dial"
import { PickExercise } from "./PickExercise"

const quiet = "h-12 rounded-full text-base text-muted-foreground"

const EFFORT = [
  ["0-1", "Close to my limit"],
  ["2-3", "Hard, but fine"],
  ["4+", "Comfortable"],
]

export function Log({
  data,
  w,
  now,
  change,
  onOverview,
  onFinish,
  keepSwap,
}: {
  data: Data
  w: Workout
  now: number
  change: (f: (w: Workout) => void) => void
  onOverview: () => void
  onFinish: () => void
  keepSwap: (from: string, to: { id: string; name: string }) => void
}) {
  const [swap, setSwap] = useState(false)
  const e = w.items[w.at]
  const x = spec(e)
  const s = e.sets[w.sel]
  const hint = suggest(data, x, status(data).full && !w.light)
  const ask = e.sets.every((q) => q.done) && !e.left
  const rest = w.restEnd ? Math.ceil((w.restEnd - now) / 1000) : null

  const edit = (f: Partial<{ w: number; r: number }>) =>
    change((d) => {
      Object.assign(d.items[d.at].sets[d.sel], f)
    })

  const finishSet = () => {
    navigator.vibrate?.(30)
    change((d) => {
      const it = d.items[d.at]
      const cur = it.sets[d.sel]
      const first = !cur.done
      cur.done = true
      if (first) {
        d.restLen = x.rest
        d.restEnd = Date.now() + x.rest * 1000
      }
      const next = it.sets.findIndex((q) => !q.done)
      if (next >= 0) {
        // Carry this set forward, so repeating it takes one tap.
        if (first) Object.assign(it.sets[next], { w: cur.w, r: cur.r })
        d.sel = next
      } else if (it.left) moveOn(d)
    })
  }

  const answer = (left: string) => {
    const more = w.items.some((q, i) => i !== w.at && !q.left && !q.skipped)
    change((d) => {
      d.items[d.at].left = left
      moveOn(d)
    })
    if (!more) onFinish()
  }

  const addSet = () =>
    change((d) => {
      const it = d.items[d.at]
      const last = it.sets.at(-1)!
      it.sets.push({ w: last.w, r: last.r, done: false })
      it.left = undefined
      d.sel = it.sets.length - 1
    })

  const dropSet = () =>
    change((d) => {
      const it = d.items[d.at]
      it.sets.splice(d.sel, 1)
      const next = it.sets.findIndex((q) => !q.done)
      d.sel = next < 0 ? it.sets.length - 1 : next
    })

  const swapTo = (to: { id: string; name: string }) => {
    const n = entry(data, to, { light: w.light, full: status(data).full })
    const from = e.from ?? e.id
    change((d) => {
      const old = d.items[d.at]
      const kept = doneSets(old)
      const fresh = { ...n, from: n.id === from ? undefined : from }
      if (kept.length) {
        d.items.splice(
          d.at,
          1,
          { ...old, sets: kept, left: old.left ?? "not asked" },
          fresh
        )
        d.at++
      } else d.items[d.at] = fresh
      d.sel = 0
    })
    // Swaps last one day unless the user says otherwise.
    const slot = preset(data, w.preset)?.slots.find(
      (q) => (q.from ?? q.id) === from
    )
    if (slot && slot.id !== n.id)
      toast(`${n.name} today`, {
        duration: 8000,
        action: { label: "Always", onClick: () => keepSwap(from, to) },
      })
  }

  return (
    <>
      <main className="mx-auto flex h-svh min-h-[35rem] max-w-lg flex-col px-5 pt-3 pb-2">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={onOverview}
            className="size-12 rounded-full bg-card shadow-card"
            aria-label="See all exercises"
          >
            <List className="size-5" />
          </Button>
          <div
            className="flex flex-1 gap-1"
            role="img"
            aria-label={`Exercise ${w.at + 1} of ${w.items.length}`}
          >
            {w.items.map((q, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${i === w.at ? "bg-hot" : q.left || q.skipped ? "bg-foreground" : "bg-foreground/15"}`}
              />
            ))}
          </div>
          <span className="min-w-12 text-right text-base font-semibold tabular-nums">
            {clock(elapsed(w, now))}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="display text-[2rem]">{e.name}</h1>
            <p className="mt-1.5 text-base leading-snug text-muted-foreground">
              {hint.last
                ? `Last time ${doneSets(hint.last).map(setText).join(", ")}`
                : "First time: start light, stop with 4-5 reps left"}
            </p>
            {hint.up && !doneSets(e).length ? (
              <p className="text-base leading-snug font-semibold text-hot-text">
                Every set reached {x.hi}, so try {hint.w} kg
              </p>
            ) : (
              x.cue && <p className="mt-0.5 text-base leading-snug">{x.cue}</p>
            )}
          </div>
          <span className="ember grid size-14 shrink-0 place-items-center rounded-[1.25rem]">
            <KindIcon id={e.id} className="size-7" />
          </span>
        </div>

        <div className="-mx-5 mt-3 flex shrink-0 [scrollbar-width:none] gap-2 overflow-x-auto px-5 py-1">
          {e.sets.map((q, i) => {
            const on = i === w.sel && !ask
            return (
              <Button
                key={i}
                variant="ghost"
                onClick={() =>
                  change((d) => {
                    d.sel = i
                  })
                }
                aria-label={`Set ${i + 1}${q.done ? `, ${setText(q)}, done` : ""}`}
                className={`h-13 min-w-20 flex-1 rounded-2xl text-base font-semibold tabular-nums ${
                  q.done
                    ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground dark:hover:bg-primary"
                    : "bg-card shadow-card hover:bg-card dark:hover:bg-card"
                } ${on ? "ring-3 ring-hot" : ""}`}
              >
                {q.done ? setText(q) : `Set ${i + 1}`}
              </Button>
            )
          })}
          {e.sets.length < 6 && (
            <Button
              variant="ghost"
              aria-label="Add a set"
              onClick={addSet}
              className="h-13 w-13 rounded-2xl text-muted-foreground"
            >
              <Plus className="size-6" />
            </Button>
          )}
        </div>

        {ask ? (
          <div className="flex flex-1 flex-col justify-end gap-2.5 pb-4">
            <h2 className="display mb-3 text-[2rem]">
              How many more could you have done?
            </h2>
            {EFFORT.map(([q, text]) => (
              <Button
                key={q}
                variant="ghost"
                className="h-20 justify-between rounded-[2rem] bg-card px-6 text-lg font-medium shadow-card hover:bg-card active:scale-[0.98] dark:hover:bg-card"
                onClick={() => answer(q)}
              >
                <span className="display text-4xl">{q}</span>
                <span className="text-muted-foreground">{text}</span>
              </Button>
            ))}
          </div>
        ) : (
          <>
            <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3">
              {s.w !== null && (
                <Dial
                  key={`w${w.at}-${w.sel}`}
                  name="weight"
                  value={s.w}
                  step={x.step}
                  label={x.unit ?? "kg"}
                  onChange={(n) => edit({ w: n })}
                />
              )}
              <Dial
                key={`r${w.at}-${w.sel}`}
                name="reps"
                value={s.r}
                step={1}
                label={`${x.side ? "reps each side" : "reps"}, aim ${x.lo}-${x.hi}`}
                onChange={(n) => edit({ r: Math.round(n) })}
              />
            </div>
            <div className="flex h-13 shrink-0 items-center gap-3 text-base">
              {rest !== null && rest > 0 ? (
                <>
                  <span className="font-semibold">Rest</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/15">
                    <span
                      className="block h-full rounded-full bg-hot transition-[width] duration-500 ease-linear"
                      style={{ width: `${(rest / (w.restLen ?? 90)) * 100}%` }}
                    />
                  </span>
                  <span className="text-xl font-bold tabular-nums">
                    {clock(rest * 1000)}
                  </span>
                </>
              ) : (
                <span
                  className={`w-full text-center ${rest === null ? "text-muted-foreground" : "font-semibold"}`}
                >
                  {rest === null
                    ? `Rest ${clock(x.rest * 1000)} after each set`
                    : "Rested. Go when you can talk easily"}
                </span>
              )}
            </div>
            <Button
              className="ember h-17 shrink-0 rounded-full text-xl font-bold active:scale-[0.98]"
              onClick={finishSet}
            >
              {s.done ? "Save change" : `Finish set ${w.sel + 1}`}
            </Button>
            <div className="mt-1 grid shrink-0 grid-cols-2">
              <Button
                variant="ghost"
                className={quiet}
                onClick={() => setSwap(true)}
              >
                <ArrowLeftRight data-icon="inline-start" />
                Swap exercise
              </Button>
              <Button
                variant="ghost"
                className={quiet}
                disabled={e.sets.length < 2}
                onClick={dropSet}
              >
                {s.done ? "Remove set" : "Skip set"}
              </Button>
            </div>
          </>
        )}
      </main>
      <PickExercise
        open={swap}
        onOpenChange={setSwap}
        data={data}
        used={w.items.map((i) => i.id)}
        note="Tap Always afterwards to keep the swap."
        title={`Swap ${e.name.toLowerCase()}`}
        first={
          e.from
            ? [e.from, ...find(e.from).swaps.filter((i) => i !== e.id)]
            : x.swaps
        }
        onPick={swapTo}
      />
    </>
  )
}

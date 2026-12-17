import { useState } from "react"
import { Check, Pause, Play, Plus, SkipForward, Undo2 } from "lucide-react"

import { KindIcon } from "@/components/art"
import { Button } from "@/components/ui/button"
import {
  clock,
  doneSets,
  elapsed,
  entry,
  moveOn,
  setText,
  spec,
  status,
  type Data,
  type Workout,
} from "@/lib/store"
import { PickExercise } from "./PickExercise"

export function Overview({
  data,
  w,
  now,
  change,
  onLog,
  onFinish,
}: {
  data: Data
  w: Workout
  now: number
  change: (f: (w: Workout) => void) => void
  onLog: () => void
  onFinish: () => void
}) {
  const [add, setAdd] = useState(false)

  const open = (i: number) => {
    change((d) => {
      d.at = i
      d.items[i].skipped = false
      d.sel = Math.max(
        0,
        d.items[i].sets.findIndex((s) => !s.done)
      )
    })
    onLog()
  }
  const toggleSkip = (i: number) =>
    change((d) => {
      d.items[i].skipped = !d.items[i].skipped
      if (d.items[i].skipped && d.at === i) moveOn(d)
    })
  const pause = () =>
    change((d) => {
      if (d.pausedAt) {
        d.pausedMs += Date.now() - d.pausedAt
        d.pausedAt = undefined
      } else {
        d.pausedAt = Date.now()
        d.restEnd = undefined
      }
    })

  const finished = w.items.filter((e) => e.left).length

  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col px-5 pt-4 pb-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="display text-[2rem]">{w.name}</h1>
          <p className="mt-1 text-base text-muted-foreground tabular-nums">
            {w.pausedAt ? "Paused at " : ""}
            {clock(elapsed(w, now))}
            {w.items.length > 0 && `, ${finished} of ${w.items.length} done`}
          </p>
        </div>
        <Button
          variant="ghost"
          className="h-12 rounded-full bg-card px-5 text-base shadow-card"
          onClick={pause}
        >
          {w.pausedAt ? (
            <Play data-icon="inline-start" />
          ) : (
            <Pause data-icon="inline-start" />
          )}
          {w.pausedAt ? "Resume" : "Pause"}
        </Button>
      </div>

      <ul className="mt-4 rounded-[2rem] bg-card p-2 shadow-card">
        {!w.items.length && (
          <li className="px-3 py-6 text-center text-lg">
            Add your first exercise to begin
          </li>
        )}
        {w.items.map((e, i) => {
          const x = spec(e)
          const done = doneSets(e)
          const current = i === w.at && !e.left && !e.skipped
          const goal = `${e.sets.length} sets, ${x.lo}-${x.hi} ${x.side ? "each side" : "reps"}`
          const line = e.skipped
            ? "Skipped today"
            : done.length
              ? done.map(setText).join(", ")
              : goal
          return (
            <li
              key={i}
              className={`flex items-center rounded-3xl pr-1 ${current ? "ember my-1" : ""}`}
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-3 rounded-3xl py-2 pl-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
                onClick={() => open(i)}
              >
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-2xl ${
                    current
                      ? "bg-white text-[#17171a]"
                      : e.left
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary"
                  }`}
                >
                  {e.left ? (
                    <Check className="size-5" strokeWidth={3} />
                  ) : (
                    <KindIcon id={e.id} />
                  )}
                </span>
                <span className={`min-w-0 ${e.skipped ? "opacity-60" : ""}`}>
                  <span className="block truncate text-lg leading-snug font-semibold">
                    {e.name}
                  </span>
                  <span
                    className={`block truncate text-base ${current ? "" : "text-muted-foreground"}`}
                  >
                    {line}
                  </span>
                </span>
              </button>
              {!e.left && (
                <Button
                  variant="ghost"
                  className={`size-12 rounded-full ${current ? "text-white hover:bg-white/20 hover:text-white dark:hover:bg-white/20" : "text-muted-foreground"}`}
                  aria-label={
                    e.skipped ? `Bring back ${e.name}` : `Skip ${e.name} today`
                  }
                  onClick={() => toggleSkip(i)}
                >
                  {e.skipped ? (
                    <Undo2 className="size-5" />
                  ) : (
                    <SkipForward className="size-5" />
                  )}
                </Button>
              )}
            </li>
          )
        })}
      </ul>

      <Button
        variant="ghost"
        className="mt-2 mb-4 h-14 rounded-full text-base font-semibold"
        onClick={() => setAdd(true)}
      >
        <Plus data-icon="inline-start" />
        Add exercise
      </Button>
      <div className="mt-auto grid grid-cols-2 gap-2.5">
        <Button
          variant="ghost"
          className="h-16 rounded-full bg-card text-lg font-bold shadow-card"
          onClick={onFinish}
        >
          Finish
        </Button>
        <Button
          className="h-16 rounded-full text-lg font-bold"
          disabled={!w.items.length}
          onClick={() => open(w.at)}
        >
          Back to sets
        </Button>
      </div>

      <PickExercise
        open={add}
        onOpenChange={setAdd}
        data={data}
        used={w.items.map((i) => i.id)}
        note="Just for today. Your plan stays the same."
        title="Add an exercise"
        first={[]}
        onPick={(e) => {
          change((d) => {
            d.items.push(
              entry(data, e, { light: w.light, full: status(data).full })
            )
            d.at = d.items.length - 1
            d.sel = 0
          })
          onLog()
        }}
      />
    </main>
  )
}

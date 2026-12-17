import { useState } from "react"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { choice, presets, type Choice, type Data } from "@/lib/store"

/**
 * Decide in advance what a day holds. `day` is a date such as 2026-12-21, or a
 * number from 0 (Monday) to 6 when setting the usual week.
 */
export function DayPicker({
  day,
  onClose,
  data,
  edit,
}: {
  day: string | number | null
  onClose: () => void
  data: Data
  edit: (f: (d: Data) => void) => void
}) {
  // Keep the last day on screen while the drawer slides away.
  const [shown, setShown] = useState<string | number>(0)
  if (day !== null && day !== shown) setShown(day)
  const [every, setEvery] = useState(false)

  const isDate = typeof shown === "string"
  const index = isDate ? (new Date(shown + "T12:00").getDay() + 6) % 7 : shown
  // 5 January 2026 was a Monday.
  const weekday = new Date(2026, 0, 5 + index).toLocaleDateString("en-GB", {
    weekday: "long",
  })
  const now = isDate ? choice(data, shown) : data.week[index]

  const set = (c: Choice) => {
    edit((d) => {
      if (isDate && !every) d.dates[shown] = c
      else {
        d.week[index] = c
        if (isDate) delete d.dates[shown]
      }
    })
  }
  const options: [string, string, string][] = [
    ["next", "Next in order", "Session A or B, whichever is due"],
    ...presets(data).map((p): [string, string, string] => [
      p.id,
      p.name,
      `${p.slots.filter((s) => !s.finisher).length} exercises`,
    ]),
    ["rest", "Rest day", "No workout planned"],
  ]

  return (
    <Drawer
      open={day !== null}
      onOpenChange={(o) => {
        if (o) return
        setEvery(false)
        onClose()
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-xl font-bold">
            {isDate
              ? new Date(shown + "T12:00").toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })
              : `Every ${weekday}`}
          </DrawerTitle>
          <DrawerDescription className="text-base">
            Choose the workout for this day.
          </DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 overflow-y-auto px-4 pb-8">
          {isDate && (
            <ToggleGroup
              type="single"
              value={every ? "every" : "once"}
              onValueChange={(v) => v && setEvery(v === "every")}
              aria-label="How often"
              spacing={1}
              className="mb-1 w-full shrink-0 rounded-full bg-secondary p-1"
            >
              {[
                ["once", "Just this day"],
                ["every", `Every ${weekday}`],
              ].map(([k, text]) => (
                <ToggleGroupItem
                  key={k}
                  value={k}
                  className="h-11 flex-1 rounded-full text-base font-semibold hover:bg-transparent data-[state=on]:bg-card data-[state=on]:shadow-sm"
                >
                  {text}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          {options.map(([t, name, text]) => (
            <button
              key={t}
              aria-pressed={now.t === t}
              onClick={() => set({ t, easy: t === "rest" ? false : now.easy })}
              className={`flex min-h-16 shrink-0 items-center gap-3 rounded-2xl border-2 bg-muted px-4 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring ${now.t === t ? "border-hot" : "border-transparent"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold">{name}</span>
                <span className="block text-base text-muted-foreground">
                  {text}
                </span>
              </span>
              {now.t === t && <Check className="size-5 text-hot-text" />}
            </button>
          ))}
          {now.t !== "rest" && (
            <label className="flex min-h-14 shrink-0 items-center justify-between gap-3 px-4 text-base font-semibold">
              Easy version, 2 light sets each
              <input
                type="checkbox"
                className="size-6 accent-[var(--hot)]"
                checked={!!now.easy}
                onChange={(e) => set({ t: now.t, easy: e.target.checked })}
              />
            </label>
          )}
          <Button
            className="mt-1 h-14 shrink-0 rounded-full text-lg font-bold"
            onClick={() => {
              setEvery(false)
              onClose()
            }}
          >
            Done
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

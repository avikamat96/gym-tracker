import { useState } from "react"
import { Check, ChevronRight, Moon, Play, Sun } from "lucide-react"

import { Gear, KindIcon } from "@/components/art"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { OTHER_TIME } from "@/lib/plan"
import {
  build,
  choice,
  dateKey,
  doneSets,
  eaten,
  liftTime,
  past,
  preset,
  presets,
  setText,
  status,
  weekStart,
  type Data,
  type Mode,
  type Workout,
} from "@/lib/store"
import { DayPicker } from "./DayPicker"
import { FoodPanel } from "./HealthPanels"

export function Today({
  data,
  onStart,
  onResume,
  edit,
  onEdit,
}: {
  data: Data
  onStart: (w: Workout) => void
  onResume: () => void
  edit: (f: (d: Data) => void) => void
  onEdit: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const st = status(data)
  const active = data.active
  const [day, setDay] = useState<string | null>(null)
  const [food, setFood] = useState<string | null>(null)
  const kcal = eaten(data.daily[dateKey()])
  const today = choice(data, dateKey())
  const rest = today.t === "rest"
  const id = today.t === "next" || rest ? st.letter : today.t
  const trained = data.history.some((w) => dateKey(w.start) === dateKey())
  const name = preset(data, id)!.name
  const { setTheme } = useTheme()
  const plan = active ?? build(data, id, today.easy ? "easy" : "plan")
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart())
    d.setDate(d.getDate() + i)
    const key = dateKey(d.getTime())
    return {
      key,
      name: d.toLocaleDateString("en-GB", { weekday: "narrow" }),
      date: d.getDate(),
      done: data.history.some((w) => dateKey(w.start) === key),
      today: key === dateKey(),
      past: key < dateKey(),
      planned: choice(data, key).t !== "rest",
    }
  })
  const pick = (l: string | null, mode: Mode) => {
    setOpen(false)
    onStart(build(data, l, mode))
  }
  const choices: [string, string, () => void][] = [
    ...presets(data)
      .filter((p) => p.id !== id)
      .map((p): [string, string, () => void] => [
        p.name,
        p.letter ? "The other full session" : "Your own workout",
        () => pick(p.id, "plan"),
      ]),
    [
      "Easy version",
      "2 easy sets each, for a tired or rough day",
      () => pick(id, "easy"),
    ],
    [
      "First 3 exercises",
      "About 25 minutes, and it still counts",
      () => pick(id, "short"),
    ],
    ["Empty workout", "Add exercises as you go", () => pick(null, "empty")],
  ]
  if (st.weekNo >= 3) {
    choices.push(
      data.doctor
        ? [
            "Week 3 step up is on",
            "Tap to go back to easy weeks",
            () => edit((d) => void (d.doctor = false)),
          ]
        : [
            "I am cleared for moderate training",
            "Turns on third sets and heavier weights",
            () => edit((d) => void (d.doctor = true)),
          ]
    )
  }

  return (
    <main className="mx-auto max-w-lg px-5 pt-4 pb-28 md:max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h1>
          <p className="text-base text-muted-foreground">
            {st.weekNo > 0 && `Week ${st.weekNo}, `}
            {st.count} of 3 sessions {st.weekNo > 0 ? "done" : "this week"}
          </p>
        </div>
        <Button
          variant="ghost"
          className="size-12 rounded-full bg-card shadow-card"
          aria-label="Switch between light and dark"
          onClick={() =>
            setTheme(
              document.documentElement.classList.contains("dark")
                ? "light"
                : "dark"
            )
          }
        >
          <Moon className="size-5 dark:hidden" />
          <Sun className="hidden size-5 dark:block" />
        </Button>
      </div>

      <ol
        className="mt-4 grid grid-cols-7 gap-1.5 md:max-w-md"
        aria-label="This week"
      >
        {days.map((d) => (
          <li key={d.key}>
            <button
              disabled={d.past || d.done}
              onClick={() => setDay(d.key)}
              aria-label={`${d.date}${d.done ? ", trained" : d.past ? "" : d.planned ? ", workout planned" : ", rest day"}${d.today ? ", today" : ""}`}
              className={`flex w-full flex-col items-center gap-1 rounded-2xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring ${d.today ? "bg-card shadow-card" : ""}`}
            >
              <span className="text-sm text-muted-foreground">{d.name}</span>
              <span
                className={`grid size-8 place-items-center rounded-full text-base font-semibold ${d.done ? "bg-hot text-white" : ""}`}
              >
                {d.done ? (
                  <Check className="size-4.5" strokeWidth={3} />
                ) : (
                  d.date
                )}
              </span>
              <span
                className={`size-1.5 rounded-full ${d.planned && !d.past && !d.done ? "bg-hot" : ""}`}
              />
            </button>
          </li>
        ))}
      </ol>

      <button
        onClick={() => setFood(dateKey())}
        className="mt-3 flex min-h-14 w-full items-center justify-between rounded-full bg-card px-5 text-left shadow-card outline-none focus-visible:ring-3 focus-visible:ring-ring md:max-w-md"
      >
        <span className="text-base font-medium">Calories eaten</span>
        {kcal === undefined ? (
          <span className="text-base font-semibold text-hot-text">Add</span>
        ) : (
          <span className="text-lg font-bold tabular-nums">
            {kcal.toLocaleString("en-GB")}
          </span>
        )}
      </button>

      <div className="mt-3 grid gap-4 md:grid-cols-2 md:items-start">
        <section className="glow relative flex min-h-[min(25rem,53svh)] flex-col justify-end overflow-hidden rounded-[2rem] p-5 shadow-card">
          <div className="absolute inset-x-0 top-0 bottom-44">
            <div className="absolute inset-0 m-auto aspect-[4/3] max-h-full w-[min(92%,21rem)]">
              <Gear
                letter={active?.letter ?? preset(data, id)!.letter ?? "A"}
              />
            </div>
          </div>
          <div className="relative">
            <h2 className="display text-[2.75rem]">
              {active?.name ?? (rest ? "Rest day" : name)}
            </h2>
            <p className="mt-1.5 text-lg">
              {active
                ? "Your workout is still open"
                : trained
                  ? `Trained today. Next up: ${name}`
                  : rest
                    ? `Next up: ${name}`
                    : `${plan.items.length} exercises, ${plan.light ? "easy day, " : ""}about ${liftTime(plan.items) + OTHER_TIME + (st.full ? 15 : 10)} min`}
            </p>
            <Button
              className="mt-4 h-16 w-full rounded-full bg-white text-lg font-bold text-[#17171a] hover:bg-white/90"
              onClick={() => (active ? onResume() : onStart(plan))}
            >
              <Play className="size-5 fill-current" />
              {active
                ? "Continue workout"
                : rest
                  ? `Start ${name} anyway`
                  : "Start workout"}
            </Button>
          </div>
        </section>

        <div>
          <section className="rounded-[2rem] bg-card p-2 shadow-card">
            <div className="flex items-center justify-between py-1 pr-1 pl-3">
              <h2 className="text-lg font-bold">In this workout</h2>
              {!active && (
                <span className="flex">
                  <Button
                    variant="ghost"
                    className="h-11 rounded-full px-3 text-base font-semibold text-hot-text hover:text-hot-text"
                    onClick={() => onEdit(id)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-11 rounded-full px-3 text-base font-semibold text-hot-text hover:text-hot-text"
                    onClick={() => setOpen(true)}
                  >
                    Change
                  </Button>
                </span>
              )}
            </div>
            <ul>
              {plan.items.map((e, i) => {
                const last = past(data, e.id)[0]?.e
                const best = last && doneSets(last).at(-1)
                return (
                  <li key={i} className="flex items-center gap-3 px-3 py-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-secondary">
                      <KindIcon id={e.id} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-base font-medium">
                      {e.name}
                    </span>
                    <span className="shrink-0 text-base text-muted-foreground tabular-nums">
                      {best ? setText(best) : `${e.sets.length} sets`}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>

      <DayPicker
        day={day}
        onClose={() => setDay(null)}
        data={data}
        edit={edit}
      />
      <FoodPanel
        day={food}
        onClose={() => setFood(null)}
        data={data}
        edit={edit}
      />
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="text-xl font-bold">
              Choose a workout
            </DrawerTitle>
            <DrawerDescription className="text-base">
              {name} is planned{rest ? " next" : " for today"}.
            </DrawerDescription>
          </DrawerHeader>
          <ItemGroup className="mx-auto max-w-md gap-2 overflow-y-auto px-4 pb-8">
            {choices.map(([title, text, act]) => (
              <Item
                key={title}
                variant="muted"
                className="rounded-2xl px-4 py-3"
                asChild
              >
                <button onClick={act}>
                  <ItemContent className="text-left">
                    <ItemTitle className="text-base font-semibold">
                      {title}
                    </ItemTitle>
                    <ItemDescription>{text}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <ChevronRight className="size-5" />
                  </ItemActions>
                </button>
              </Item>
            ))}
          </ItemGroup>
        </DrawerContent>
      </Drawer>
    </main>
  )
}

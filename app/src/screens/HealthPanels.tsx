import { useState, type FormEvent } from "react"
import { Check, Minus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { phone, type HealthNews } from "@/lib/phone"
import { eaten, weekAverage, type Data } from "@/lib/store"

const steps = {
  on: "Sharing steps",
  off: "Can share steps. Allow Steps for it in Health Connect.",
  cannot: "This version does not share steps",
  missing: "Not installed on this phone",
}
const food = {
  on: "Sharing food",
  off: "Can share food. Allow Nutrition for it in Health Connect.",
  cannot: "Does not share food, so type your daily total here",
  missing: "Not installed on this phone",
}

/** Where steps and calories come from, and what each app is able to share. */
export function HealthPanel({
  open,
  onOpenChange,
  data,
  health,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  data: Data
  health: HealthNews | null
}) {
  const mean = weekAverage(data)
  const ready = phone?.hasHealth()
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-xl font-bold">
            Steps and food
          </DrawerTitle>
          <DrawerDescription className="text-base">
            {!phone
              ? "Steps work in the phone app. You can type calories anywhere."
              : ready
                ? "Read from Health Connect. The numbers stay on this phone."
                : "Automatic steps need Android 14 or newer."}
          </DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto w-full max-w-md overflow-y-auto px-5 pb-8">
          {(mean.steps || mean.kcal) && (
            <dl className="mb-4 grid grid-cols-2 gap-4">
              {(
                [
                  ["Steps a day", mean.steps],
                  ["Calories a day", mean.kcal],
                ] as const
              ).map(([name, m]) => (
                <div key={name}>
                  <dt className="text-base text-muted-foreground">{name}</dt>
                  <dd className="text-3xl font-bold tracking-tight tabular-nums">
                    {m ? m.value.toLocaleString("en-GB") : "None"}
                  </dd>
                  {m && (
                    <dd className="text-base text-muted-foreground">
                      {m.n} of the last 7 days
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          )}
          {ready && health && (
            <ul className="divide-y border-y">
              {(
                [
                  [
                    "Gym tracker",
                    health.steps && health.food
                      ? "Can read steps and food"
                      : health.steps
                        ? "Can read steps, not food"
                        : health.food
                          ? "Can read food, not steps"
                          : "Not connected yet",
                    health.steps && health.food,
                  ],
                  [
                    "Samsung Health",
                    steps[health.samsung],
                    health.samsung === "on",
                  ],
                  [
                    "HealthifyMe",
                    food[health.healthify],
                    health.healthify === "on",
                  ],
                ] as const
              ).map(([name, text, good]) => (
                <li key={name} className="flex items-center gap-3 py-3">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full ${good ? "bg-hot text-on-hot" : "bg-secondary text-muted-foreground"}`}
                  >
                    {good ? (
                      <Check className="size-5" strokeWidth={3} />
                    ) : (
                      <Minus className="size-5" />
                    )}
                  </span>
                  <span className="text-base">
                    <span className="block font-semibold">{name}</span>
                    <span className="block text-muted-foreground">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {health?.failed && (
            <p className="mt-3 text-base">
              Health Connect did not answer. Close the app and open it again.
            </p>
          )}
          {ready && (
            <div className="mt-5 grid gap-2">
              {!(health?.steps && health.food) && (
                <Button
                  className="h-15 rounded-full text-lg font-bold"
                  onClick={() => phone?.healthAsk()}
                >
                  Connect
                </Button>
              )}
              <Button
                variant="secondary"
                className="h-14 rounded-full text-base font-semibold"
                onClick={() => phone?.healthSettings()}
              >
                Open Health Connect
              </Button>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** Type the day's calorie total, for food apps that keep it to themselves. */
export function FoodPanel({
  day,
  onClose,
  data,
  edit,
}: {
  day: string | null
  onClose: () => void
  data: Data
  edit: (f: (d: Data) => void) => void
}) {
  // Keep the last day on screen while the drawer slides away.
  const [shown, setShown] = useState("")
  if (day !== null && day !== shown) setShown(day)
  const x = data.daily[shown]

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const text = String(new FormData(e.currentTarget).get("kcal"))
    const n = Math.round(Number(text.replace(/[,\s]/g, "")))
    if (text.trim() && !(n > 0 && n < 20000))
      return void toast("Enter the day's total, such as 1850.")
    edit((d) => {
      const now = { ...d.daily[shown] }
      if (text.trim()) now.typed = n
      else delete now.typed
      d.daily[shown] = now
    })
    onClose()
  }

  return (
    <Drawer open={day !== null} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-xl font-bold">
            Calories eaten
          </DrawerTitle>
          <DrawerDescription className="text-base">
            {shown &&
              new Date(shown + "T12:00").toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            {x?.kcal
              ? `. Your food app shared ${x.kcal.toLocaleString("en-GB")}. Leave this empty to use it.`
              : ". Copy the total from HealthifyMe."}
          </DrawerDescription>
        </DrawerHeader>
        <form
          key={shown}
          className="mx-auto grid w-full max-w-md gap-3 px-5 pb-8"
          onSubmit={submit}
        >
          <label className="text-base font-semibold">
            Total for the day, kcal
            <Input
              name="kcal"
              inputMode="numeric"
              autoComplete="off"
              defaultValue={x?.typed ?? (x?.kcal ? "" : eaten(x))}
              className="mt-1 h-16 rounded-full px-6 text-2xl font-bold md:text-2xl"
            />
          </label>
          <Button
            type="submit"
            className="mt-1 h-16 rounded-full text-lg font-bold"
          >
            Save
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  )
}

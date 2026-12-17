import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { clock, doneSets, elapsed, volume, type Workout } from "@/lib/store"

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [string, string][]
  onChange: (v: string) => void
}) {
  return (
    <div>
      <p className="mb-2 text-base font-semibold">{label}</p>
      <ToggleGroup
        type="single"
        variant="outline"
        className="w-full"
        aria-label={label}
        value={value}
        onValueChange={(v) => v && onChange(v)}
      >
        {options.map(([k, text]) => (
          <ToggleGroupItem
            key={k}
            value={k}
            className="h-14 flex-1 rounded-full text-base font-semibold data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

export function Finish({
  open,
  w,
  now,
  onOpenChange,
  onSave,
  onDiscard,
}: {
  open: boolean
  w: Workout
  now: number
  onOpenChange: (o: boolean) => void
  onSave: (cardio: number, pain: string) => void
  onDiscard: () => void
}) {
  const [cardio, setCardio] = useState("")
  const [pain, setPain] = useState("")
  const sets = w.items.reduce((t, e) => t + doneSets(e).length, 0)
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="display text-4xl">
            {sets ? "Nice work" : "Nothing logged yet"}
          </DrawerTitle>
          <DrawerDescription className="text-base">
            {clock(elapsed(w, now))}, {sets} {sets === 1 ? "set" : "sets"},{" "}
            {Math.round(volume(w)).toLocaleString("en-GB")} kg lifted
          </DrawerDescription>
        </DrawerHeader>
        {sets > 0 && (
          <div className="mx-auto grid w-full max-w-md gap-4 px-5">
            <Choice
              label="Cardio, minutes"
              value={cardio}
              onChange={setCardio}
              options={["0", "10", "15", "20"].map((c) => [c, c])}
            />
            <Choice
              label="Shoulder or back pain, out of 10"
              value={pain}
              onChange={setPain}
              options={[
                ["none", "None"],
                ["1-2", "1-2"],
                ["3+", "3 or more"],
              ]}
            />
          </div>
        )}
        <DrawerFooter className="mx-auto w-full max-w-md px-5 pb-8">
          {sets > 0 ? (
            <Button
              className="ember h-17 rounded-full text-xl font-bold"
              disabled={!cardio || !pain}
              onClick={() => onSave(+cardio, pain)}
            >
              Save workout
            </Button>
          ) : (
            <Button
              variant="destructive"
              className="h-14 rounded-2xl text-base"
              onClick={onDiscard}
            >
              Delete this workout
            </Button>
          )}
          <Button
            variant="ghost"
            className="h-12 text-base"
            onClick={() => onOpenChange(false)}
          >
            Keep going
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

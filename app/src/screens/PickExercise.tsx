import { useState } from "react"

import { KindIcon } from "@/components/art"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { custom, EXERCISES, find } from "@/lib/plan"
import { doneSets, past, setText, type Data } from "@/lib/store"

/** Movements the approved plan leaves out, with its safer option. */
const CARE: [RegExp, string][] = [
  [
    /barbell bench|bench press|overhead|military|shoulder press|\bdips?\b|upright|behind/i,
    "Your plan leaves this out because of your shoulders. Dumbbell press or low lateral raises are the safer option.",
  ],
  [
    /dead ?lift|back extension|swing|barbell squat|back squat|romanian|\brdl\b/i,
    "Your plan leaves this out because of your lower back. Leg press or glute bridge is the safer option.",
  ],
  [
    /row(er|ing) machine|\brower\b|sprint|running|jump/i,
    "Your plan leaves this out for now. An easy walk or bike ride is the safer option.",
  ],
]

export function PickExercise({
  open,
  onOpenChange,
  data,
  used,
  note,
  title,
  first,
  onPick,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  data: Data
  used: string[]
  note: string
  title: string
  first: string[]
  onPick: (e: { id: string; name: string }) => void
}) {
  const [q, setQ] = useState("")
  const term = q.trim().toLowerCase()
  const mine = new Map(
    data.history.flatMap((h) =>
      h.items
        .filter((i) => i.id.startsWith("my-"))
        .map((i) => [i.id, find(i.id, i.name)] as const)
    )
  )
  const all = [
    ...first.map((i) => find(i)),
    ...mine.values(),
    ...EXERCISES.filter((e) => !first.includes(e.id)),
  ]
  const list = all.filter(
    (e) => !used.includes(e.id) && e.name.toLowerCase().includes(term)
  )
  const care = term.length > 2 && CARE.find(([r]) => r.test(term))?.[1]

  const close = (o: boolean) => {
    onOpenChange(o)
    if (!o) setQ("")
  }
  const pick = (id: string, name: string) => {
    onPick({ id, name })
    close(false)
  }

  return (
    <Drawer open={open} onOpenChange={close}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-xl font-bold">{title}</DrawerTitle>
          <DrawerDescription className="text-base">
            {first.length ? "Your plan's alternatives come first. " : ""}
            {note}
          </DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto flex w-full max-w-md [scrollbar-width:none] flex-col gap-3 overflow-y-auto px-4 pt-1 pb-8">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find or type an exercise"
            aria-label="Find or type an exercise"
            className="h-13 shrink-0 rounded-full px-5 text-base md:text-base"
          />
          {care && (
            <p className="rounded-2xl border-2 border-hot p-3 text-base">
              {care}
            </p>
          )}
          {term.length > 1 &&
            !all.some((e) => e.name.toLowerCase() === term) && (
              <Button
                className="h-13 shrink-0 rounded-full text-base"
                onClick={() => pick(custom(q).id, q.trim())}
              >
                Use "{q.trim()}"
              </Button>
            )}
          <ItemGroup className="gap-2">
            {list.map((e) => {
              const last = past(data, e.id)[0]?.e
              return (
                <Item
                  key={e.id}
                  variant="muted"
                  className="rounded-2xl p-2"
                  asChild
                >
                  <button onClick={() => pick(e.id, e.name)}>
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl ${first.includes(e.id) ? "ember" : "bg-card"}`}
                    >
                      <KindIcon id={e.id} />
                    </span>
                    <ItemContent className="text-left">
                      <ItemTitle className="text-base font-semibold">
                        {e.name}
                      </ItemTitle>
                      {(last || first.includes(e.id)) && (
                        <ItemDescription>
                          {last
                            ? `Last time ${doneSets(last).map(setText).join(", ")}`
                            : "Suggested in your plan"}
                        </ItemDescription>
                      )}
                    </ItemContent>
                  </button>
                </Item>
              )
            })}
          </ItemGroup>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

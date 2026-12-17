import { useEffect, useRef, useState } from "react"
import { ChevronRight, Download, FileText, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { phone } from "@/lib/phone"
import { newId, preset, presets, type Data } from "@/lib/store"
import { DayPicker } from "./DayPicker"

const FILES = `${import.meta.env.BASE_URL}plan/`

/** The approved programme, exactly as written. Edits in the app never change it. */
function Original() {
  const [html, setHtml] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [parts, setParts] = useState<{ id: string; text: string }[]>([])
  const box = useRef<HTMLElement>(null)

  useEffect(() => {
    const stop = new AbortController()
    fetch(`${FILES}plan.html`, { signal: stop.signal })
      .then(async (r) => {
        const text = await r.text()
        // A missing file can come back as the app's own page.
        if (!r.ok || !text.startsWith("<!--plan-->")) throw new Error()
        setHtml(text)
      })
      .catch(() => stop.signal.aborted || setMissing(true))
    return () => stop.abort()
  }, [])
  useEffect(() => {
    const found = [...(box.current?.querySelectorAll("h2[id]") ?? [])]
    setParts(found.map((h) => ({ id: h.id, text: h.textContent ?? "" })))
  }, [html])

  if (missing)
    return (
      <p className="mt-6 text-lg">
        Your plan file is not on this device yet, so there is nothing to read
        here.
      </p>
    )
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-2.5 md:max-w-md">
        <Button asChild className="h-14 rounded-full text-base font-bold">
          <a
            href={`${FILES}plan.pdf`}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              if (!phone) return
              e.preventDefault()
              phone.plan(false)
            }}
          >
            <FileText data-icon="inline-start" />
            Open PDF
          </a>
        </Button>
        <Button
          asChild
          variant="ghost"
          className="h-14 rounded-full bg-card text-base font-bold shadow-card"
        >
          <a
            href={`${FILES}plan.pdf`}
            download="my-workout-plan.pdf"
            onClick={(e) => {
              if (!phone) return
              e.preventDefault()
              phone.plan(true)
            }}
          >
            <Download data-icon="inline-start" />
            Save PDF
          </a>
        </Button>
      </div>
      <nav
        aria-label="Sections"
        className="sticky top-0 z-5 -mx-5 mt-2 flex [scrollbar-width:none] gap-2 overflow-x-auto bg-background px-5 py-2"
      >
        {parts.map((p) => (
          <button
            key={p.id}
            onClick={() =>
              document.getElementById(p.id)?.scrollIntoView({ block: "start" })
            }
            className="h-11 shrink-0 rounded-full bg-card px-4 text-base font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            {p.text.replace(/^\d+\. /, "")}
          </button>
        ))}
      </nav>
      {/* Built from the plan file by scripts/make-plan.mjs, never from outside. */}
      <article
        ref={box}
        className="paper mt-2 rounded-[2rem] bg-card px-5 py-6 shadow-card md:px-12 md:py-10"
        dangerouslySetInnerHTML={{ __html: html ?? "" }}
      />
    </>
  )
}

export function Plan({
  data,
  edit,
  onEdit,
}: {
  data: Data
  edit: (f: (d: Data) => void) => void
  onEdit: (id: string) => void
}) {
  const [tab, setTab] = useState(
    () => sessionStorage.getItem("plan-tab") ?? "week"
  )
  const [day, setDay] = useState<number | null>(null)
  const show = (t: string) => {
    sessionStorage.setItem("plan-tab", t)
    setTab(t)
  }
  const add = () => {
    const id = newId()
    edit((d) => {
      d.presets.push({ id, name: "New workout", letter: null, slots: [] })
    })
    onEdit(id)
  }

  return (
    <main className="mx-auto max-w-lg px-5 pt-4 pb-28 md:max-w-4xl">
      <h1 className="flex min-h-12 items-center text-2xl font-bold tracking-tight">
        Plan
      </h1>
      <ToggleGroup
        type="single"
        value={tab}
        onValueChange={(t) => t && show(t)}
        aria-label="Plan view"
        spacing={1}
        className="mt-1 w-full rounded-full bg-foreground/8 p-1 md:max-w-md"
      >
        {[
          ["week", "My week"],
          ["original", "Original plan"],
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

      {tab === "original" ? (
        <Original />
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
          <section className="rounded-[2rem] bg-card p-2 shadow-card">
            <h2 className="px-3 pt-2 pb-1 text-lg font-bold">Each day</h2>
            {data.week.map((c, i) => {
              const p = preset(data, c.t)
              const rest = c.t === "rest"
              return (
                <button
                  key={i}
                  onClick={() => setDay(i)}
                  className="flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 text-left text-base outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span
                    className={`size-2.5 rounded-full ${rest ? "bg-foreground/15" : "bg-hot"}`}
                  />
                  <span className="w-24 font-semibold">
                    {new Date(2026, 0, 5 + i).toLocaleDateString("en-GB", {
                      weekday: "long",
                    })}
                  </span>
                  <span
                    className={`min-w-0 flex-1 truncate ${rest ? "text-muted-foreground" : ""}`}
                  >
                    {rest ? "Rest" : (p?.name ?? "Next in order")}
                    {c.easy && !rest && ", easy"}
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </button>
              )
            })}
          </section>

          <section className="rounded-[2rem] bg-card p-2 shadow-card">
            <h2 className="px-3 pt-2 pb-1 text-lg font-bold">Workouts</h2>
            {presets(data).map((p) => (
              <button
                key={p.id}
                onClick={() => onEdit(p.id)}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-lg font-bold">
                  {p.letter ?? p.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">
                    {p.name}
                  </span>
                  <span className="block truncate text-base text-muted-foreground">
                    {p.slots.filter((s) => !s.finisher).length} exercises
                    {p.letter &&
                      data.presets.some((q) => q.id === p.id) &&
                      ", edited"}
                  </span>
                </span>
                <span className="text-base font-semibold text-hot-text">
                  Edit
                </span>
                <ChevronRight className="size-5 text-muted-foreground" />
              </button>
            ))}
            <Button
              variant="ghost"
              className="h-13 w-full rounded-full text-base font-semibold"
              onClick={add}
            >
              <Plus data-icon="inline-start" />
              New workout
            </Button>
          </section>
        </div>
      )}
      <DayPicker
        day={day}
        onClose={() => setDay(null)}
        data={data}
        edit={edit}
      />
    </main>
  )
}

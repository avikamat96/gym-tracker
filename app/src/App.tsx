import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { TabBar } from "@/components/tab-bar"
import { Toaster } from "@/components/ui/sonner"
import { phone, type HealthNews } from "@/lib/phone"
import {
  status,
  swapAlways,
  useData,
  type Body,
  type Data,
  type Workout,
} from "@/lib/store"
import { Finish } from "@/screens/Finish"
import { Log } from "@/screens/Log"
import { Overview } from "@/screens/Overview"
import { Plan } from "@/screens/Plan"
import { EditPreset } from "@/screens/EditPreset"
import { Progress, type ProgressView } from "@/screens/Progress"
import { Today } from "@/screens/Today"

type View = "today" | "log" | "overview" | "plan" | "edit" | ProgressView

const saveFailed = () => {
  toast.error(
    "This browser is not saving your workouts. Check its storage settings.",
    {
      id: "save",
      duration: Infinity,
    }
  )
}

export default function App() {
  const { data, setData } = useData(saveFailed)
  const [view, setView] = useState<View>("today")
  const [finish, setFinish] = useState(false)
  const [editing, setEditing] = useState("A")
  const [now, setNow] = useState(() => Date.now())
  const w = data.active

  // Steps and food arrive when the app opens or comes back to the front.
  const [health, setHealth] = useState<HealthNews | null>(null)
  useEffect(() => {
    window.phoneHealth = (news) => {
      setHealth(news)
      const found = Object.entries(news.days)
      if (!found.length) return
      setData((d) => {
        const daily = { ...d.daily }
        for (const [key, x] of found) daily[key] = { ...daily[key], ...x }
        return { ...d, daily }
      })
    }
    phone?.healthRead()
    return () => {
      window.phoneHealth = undefined
    }
  }, [setData])

  // The phone's back button moves between screens instead of closing the app.
  const go = useCallback((v: View) => {
    history.pushState({ v }, "")
    setView(v)
    scrollTo(0, 0)
  }, [])
  useEffect(() => {
    history.scrollRestoration = "manual"
    const back = (e: PopStateEvent) => {
      setView((e.state?.v as View) ?? "today")
      scrollTo(0, 0)
    }
    addEventListener("popstate", back)
    return () => removeEventListener("popstate", back)
  }, [])

  // Session A is orange and B is berry. Set on the root so drawers match too.
  const letter = w?.letter ?? status(data).letter
  useEffect(() => {
    document.documentElement.dataset.session = letter
  }, [letter])

  const open = !!w
  const running = open && !w.pausedAt
  useEffect(() => {
    if (!open) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [open])

  // Keep the screen on while training.
  useEffect(() => {
    phone?.awake(running)
    if (!running || phone) return
    let lock: WakeLockSentinel | undefined
    let gone = false
    const ask = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const l = await navigator.wakeLock?.request("screen")
        if (gone) l?.release()
        else lock = l
      } catch {
        // Not allowed, for example in battery saver. The timer still works.
      }
    }
    ask()
    document.addEventListener("visibilitychange", ask)
    return () => {
      gone = true
      document.removeEventListener("visibilitychange", ask)
      lock?.release()
    }
  }, [running])

  const restEnd = w?.restEnd
  const buzzed = useRef(0)
  useEffect(() => {
    if (!restEnd || now < restEnd || buzzed.current === restEnd) return
    buzzed.current = restEnd
    if (now - restEnd >= 5000) return
    if (phone) phone.buzz()
    else navigator.vibrate?.([200, 100, 200])
  }, [now, restEnd])

  const change = (f: (w: Workout) => void) => {
    setNow(Date.now())
    setData((d) => {
      if (!d.active) return d
      const active = structuredClone(d.active)
      f(active)
      return { ...d, active }
    })
  }
  const edit = (f: (d: Data) => void) =>
    setData((d) => {
      const next = structuredClone(d)
      f(next)
      return next
    })
  const openPreset = (id: string) => {
    setEditing(id)
    go("edit")
  }
  const start = (active: Workout) => {
    setNow(Date.now())
    setData((d) => ({ ...d, active }))
    go(active.items.length ? "log" : "overview")
  }
  const close = () => {
    setFinish(false)
    go("today")
  }
  const save = (cardio: number, pain: string) => {
    const end = w?.pausedAt ?? Date.now()
    setData((d) =>
      d.active
        ? {
            ...d,
            active: null,
            history: [
              {
                ...d.active,
                end,
                pausedAt: undefined,
                restEnd: undefined,
                cardio,
                pain,
              },
              ...d.history,
            ],
          }
        : d
    )
    close()
    toast.success("Workout saved")
  }
  const addBody = (b: Body) =>
    setData((d) => ({
      ...d,
      body: [
        ...d.body.filter((x) => x.date !== b.date),
        { ...d.body.find((x) => x.date === b.date), ...b },
      ],
    }))

  let screen = view
  if (!w && (view === "log" || view === "overview")) screen = "today"
  else if (view === "log" && !w?.items.length) screen = "overview"

  return (
    <>
      {screen === "today" && (
        <Today
          data={data}
          onStart={start}
          onResume={() => go("log")}
          edit={edit}
          onEdit={openPreset}
        />
      )}
      {screen === "log" && w && (
        <Log
          data={data}
          w={w}
          now={now}
          change={change}
          onOverview={() => go("overview")}
          onFinish={() => setFinish(true)}
          keepSwap={(from, to) => edit((d) => swapAlways(d, from, to))}
        />
      )}
      {screen === "overview" && w && (
        <Overview
          data={data}
          w={w}
          now={now}
          change={change}
          onLog={() => go("log")}
          onFinish={() => setFinish(true)}
        />
      )}
      {(screen === "progress" || screen === "lifts" || screen === "lift") && (
        <Progress
          view={screen}
          go={go}
          data={data}
          addBody={addBody}
          restore={setData}
          edit={edit}
          health={health}
        />
      )}
      {screen === "plan" && (
        <Plan data={data} edit={edit} onEdit={openPreset} />
      )}
      {screen === "edit" && (
        <EditPreset
          key={editing}
          id={editing}
          data={data}
          edit={edit}
          onOpen={openPreset}
          onBack={() => history.back()}
        />
      )}
      {screen !== "log" && screen !== "overview" && screen !== "edit" && (
        <TabBar
          tab={screen === "lifts" || screen === "lift" ? "progress" : screen}
          onTab={(t) => t !== screen && go(t)}
        />
      )}
      {w && (
        <Finish
          open={finish}
          w={w}
          now={now}
          onOpenChange={setFinish}
          onSave={save}
          onDiscard={() => {
            setData((d) => ({ ...d, active: null }))
            close()
          }}
        />
      )}
      <Toaster position="top-center" />
    </>
  )
}

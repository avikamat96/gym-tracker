import { CalendarDays, ChartNoAxesColumn, House } from "lucide-react"

export type Tab = "today" | "plan" | "progress"

const TABS = [
  ["today", "Today", House],
  ["plan", "Plan", CalendarDays],
  ["progress", "Progress", ChartNoAxesColumn],
] as const

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-background from-35% to-transparent pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex gap-1 rounded-full border bg-card p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.28)]">
        {TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => onTab(id)}
            className={`flex h-12 items-center gap-2 rounded-full px-4 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring ${
              tab === id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            <Icon className="size-5" />
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}

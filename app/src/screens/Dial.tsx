import { useEffect, useRef, useState } from "react"
import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/** A big number between - and + buttons. Hold to keep going, or tap the number to type. */
export function Dial({
  value,
  step,
  label,
  name,
  onChange,
}: {
  value: number
  step: number
  label: string
  name: string
  onChange: (n: number) => void
}) {
  const [text, setText] = useState<string | null>(null)
  const live = useRef(value)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    live.current = value
  }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])

  const stop = () => clearTimeout(timer.current)
  const bump = (by: number) => {
    live.current = Math.max(0, Math.round((live.current + by) * 10) / 10)
    onChange(live.current)
  }
  const hold = (by: number) => {
    stop()
    bump(by)
    const again = () => {
      bump(by)
      timer.current = setTimeout(again, 110)
    }
    timer.current = setTimeout(again, 420)
  }
  const commit = () => {
    const n = parseFloat((text ?? "").replace(",", "."))
    if (n >= 0) onChange(Math.round(n * 10) / 10)
    setText(null)
  }
  const control = (by: number, word: string, Icon: typeof Plus) => (
    <Button
      variant="ghost"
      aria-label={`${word} ${name}`}
      className="size-16 rounded-full bg-secondary hover:bg-border active:scale-95 dark:hover:bg-border"
      onPointerDown={(e) => e.button === 0 && hold(by)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && bump(by)}
    >
      <Icon className="size-7" />
    </Button>
  )

  return (
    <div className="flex min-h-24 flex-1 items-center justify-between rounded-[2rem] bg-card px-4 shadow-card">
      {control(-step, "Less", Minus)}
      <label className="block min-w-0 flex-1 text-center">
        <Input
          aria-label={name}
          inputMode="decimal"
          autoComplete="off"
          value={text ?? String(value)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="display h-15 rounded-2xl border-0 bg-transparent px-0 text-center text-[3.75rem] tabular-nums md:text-[3.75rem] dark:bg-transparent"
        />
        <span className="text-base text-muted-foreground">{label}</span>
      </label>
      {control(step, "More", Plus)}
    </div>
  )
}

import { toast } from "sonner"

import { phone } from "./phone"
import { find } from "./plan"
import { dateKey, doneSets, eaten, elapsed, preset, type Data } from "./store"

export const exportText = (data: Data) =>
  `Gym tracker data for Claude, ${dateKey()}. Weights are in kg. "left" is how many more reps I could have done.\n\n` +
  JSON.stringify(
    {
      format: "gym-tracker",
      version: 1,
      exported: dateKey(),
      body: data.body,
      days: Object.entries(data.daily)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, x]) => ({
          date,
          steps: x.steps,
          caloriesEaten: eaten(x),
        })),
      week: data.week.map((c) => preset(data, c.t)?.name ?? c.t),
      editedWorkouts: data.presets.map((p) => ({
        name: p.name,
        exercises: p.slots.map(({ from, ...s }) => ({
          ...s,
          wAt: undefined,
          insteadOf: from && find(from).name,
        })),
      })),
      sessions: data.history.map((w) => ({
        date: dateKey(w.start),
        name: w.name,
        light: w.light,
        minutes: Math.round(elapsed(w) / 6e4),
        cardioMinutes: w.cardio,
        pain: w.pain,
        exercises: w.items.map((e) => ({
          name: e.name,
          swappedFrom: e.from && find(e.from).name,
          skipped: e.skipped || undefined,
          left: e.left,
          sets: doneSets(e).map((s) => ({ kg: s.w ?? undefined, reps: s.r })),
        })),
      })),
    },
    null,
    1
  )

/** Opens the phone's share menu. Browsers rarely share .json files, so this is a .txt file. */
export async function shareData(data: Data) {
  if (phone) return phone.share(`gym-${dateKey()}.txt`, exportText(data))
  const file = new File([exportText(data)], `gym-${dateKey()}.txt`, {
    type: "text/plain",
  })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Gym tracker data" })
      return
    } catch (e) {
      if ((e as Error).name === "AbortError") return
    }
  }
  download(file)
  toast("File saved. Attach it in Claude.")
}

/** Everything in the app, for moving to another phone or after a reinstall. */
export const backUp = (data: Data) => {
  const name = `gym-backup-${dateKey()}.json`
  const text = JSON.stringify(data)
  if (phone) return phone.save(name, text)
  download(new File([text], name, { type: "application/json" }))
  toast("Backup saved to your downloads.")
}

const download = (file: File) => {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

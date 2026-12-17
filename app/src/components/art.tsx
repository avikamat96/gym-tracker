import { Dumbbell, PersonStanding } from "lucide-react"

import { kind } from "@/lib/plan"
import type { Letter } from "@/lib/store"

const Steel = ({ id, across = false }: { id: string; across?: boolean }) => (
  <linearGradient id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>
    <stop offset="0" stopColor="#70747f" />
    <stop offset=".14" stopColor="#ffffff" />
    <stop offset=".34" stopColor="#b9bdc8" />
    <stop offset=".66" stopColor="#5d616c" />
    <stop offset=".88" stopColor="#2b2d34" />
    <stop offset="1" stopColor="#565a65" />
  </linearGradient>
)

const Rubber = ({ id }: { id: string }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor="#3d3e46" />
    <stop offset=".1" stopColor="#a1a3ae" />
    <stop offset=".24" stopColor="#4d4f59" />
    <stop offset=".62" stopColor="#1d1e23" />
    <stop offset="1" stopColor="#0b0c0e" />
  </linearGradient>
)

const Knurl = () => (
  <pattern id="knurl" width="6" height="6" patternUnits="userSpaceOnUse">
    <path d="M0 6 6 0M0 0 6 6" stroke="#15161a" strokeOpacity=".4" />
  </pattern>
)

/** One end of the dumbbell. The other end is this, mirrored. */
const Head = () => (
  <g>
    <rect x="30" y="128" width="20" height="44" rx="7" fill="url(#steel)" />
    <rect x="44" y="84" width="32" height="132" rx="10" fill="url(#rubber)" />
    <rect x="72" y="64" width="46" height="172" rx="12" fill="url(#rubber)" />
    <rect
      x="74"
      y="74"
      width="3"
      height="150"
      rx="1.5"
      fill="#000"
      fillOpacity=".45"
    />
    <rect
      x="112"
      y="76"
      width="2.5"
      height="146"
      rx="1"
      fill="#fff"
      fillOpacity=".22"
    />
    <rect x="116" y="120" width="16" height="60" rx="5" fill="url(#steel)" />
  </g>
)

const Bell = () => (
  <svg viewBox="0 0 400 300" aria-hidden className="size-full overflow-visible">
    <defs>
      <Steel id="steel" />
      <Rubber id="rubber" />
      <Knurl />
      <radialGradient id="shade">
        <stop offset="0" stopColor="#3a0a00" stopOpacity=".55" />
        <stop offset="1" stopColor="#3a0a00" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="215" cy="268" rx="190" ry="34" fill="url(#shade)" />
    <g transform="rotate(-24 200 150)">
      <rect
        x="126"
        y="132"
        width="148"
        height="36"
        rx="10"
        fill="url(#steel)"
      />
      <rect x="146" y="132" width="108" height="36" fill="url(#knurl)" />
      <Head />
      <g transform="matrix(-1 0 0 1 400 0)">
        <Head />
      </g>
    </g>
  </svg>
)

const Handle = () => (
  <svg viewBox="0 0 400 300" aria-hidden className="size-full overflow-visible">
    <defs>
      <Steel id="steel" />
      <Steel id="pole" across />
      <Rubber id="rubber" />
      <Knurl />
      <radialGradient id="shade">
        <stop offset="0" stopColor="#38001a" stopOpacity=".5" />
        <stop offset="1" stopColor="#38001a" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="200" cy="282" rx="170" ry="26" fill="url(#shade)" />
    <g transform="translate(58 0) rotate(9 200 -200)">
      <rect x="194" y="-260" width="12" height="300" fill="url(#pole)" />
      <rect x="183" y="30" width="34" height="34" rx="9" fill="url(#pole)" />
      <rect
        x="188"
        y="58"
        width="24"
        height="46"
        rx="12"
        fill="none"
        stroke="url(#pole)"
        strokeWidth="9"
      />
      <path
        d="M200 104 94 214M200 104 306 214"
        stroke="#26272d"
        strokeWidth="20"
        strokeLinecap="round"
      />
      <path
        d="M198 101 92 211M202 101 304 207"
        stroke="#8d909b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="200" cy="106" r="17" fill="url(#steel)" />
      <rect x="76" y="198" width="248" height="46" rx="14" fill="url(#steel)" />
      <rect
        x="104"
        y="194"
        width="192"
        height="54"
        rx="16"
        fill="url(#rubber)"
      />
      <rect
        x="112"
        y="200"
        width="176"
        height="42"
        rx="10"
        fill="url(#knurl)"
      />
    </g>
  </svg>
)

/** The big picture on Today: a dumbbell for session A, a cable handle for session B. */
export const Gear = ({ letter }: { letter: Letter }) =>
  letter === "A" ? <Bell /> : <Handle />

/** Shows at a glance which equipment an exercise needs. */
export function KindIcon({
  id,
  className = "size-5",
}: {
  id: string
  className?: string
}) {
  const k = kind(id)
  if (k === "dumbbell") return <Dumbbell aria-hidden className={className} />
  if (k === "body") return <PersonStanding aria-hidden className={className} />
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {k === "cable" ? (
        <path d="M12 2v6M12 8 5 18M12 8l7 10M3 19h18" />
      ) : (
        <path d="M12 2v7M6 9h12v4H6zM6 13h12v4H6zM6 17h12v4H6z" />
      )}
    </svg>
  )
}

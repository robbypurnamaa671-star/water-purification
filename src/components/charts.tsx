// Hand-written SVG charts: no chart library. Single-series line charts with a reference
// band, tap/hover crosshair with tooltip, and a sparkline for the dashboard.
import { useEffect, useMemo, useRef, useState } from 'react'
import { fmtDateTime, fmtShort, parseDateTime } from '../lib/date'
import { fmtNum } from '../lib/num'
import type { Point } from '../lib/quality'

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(320)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

function niceTicks(lo: number, hi: number, count = 4): number[] {
  const span = hi - lo || 1
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const start = Math.floor(lo / step) * step
  const out: number[] = []
  for (let v = start; v <= hi + step * 0.001; v += step) out.push(Math.round(v / step) * step)
  return out
}

export function LineChart({
  points, band, unit, dec, height = 200, label,
}: {
  points: Point[]
  band?: { lo: number | null; hi: number | null; label: string } | null
  unit: string
  dec: number
  height?: number
  label: string
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const pad = { l: 44, r: 14, t: 14, b: 26 }
  const W = width
  const H = height

  const g = useMemo(() => {
    const ts = points.map((p) => parseDateTime(p.t).getTime())
    const vs = points.map((p) => p.v)
    let lo = Math.min(...vs)
    let hi = Math.max(...vs)
    if (band) {
      // Show the band edge only when the data is near it, so the data keeps the vertical space.
      if (band.lo !== null && band.lo >= lo - (hi - lo || 1) * 1.5) lo = Math.min(lo, band.lo)
      if (band.hi !== null && band.hi <= hi + (hi - lo || 1) * 1.5) hi = Math.max(hi, band.hi)
    }
    if (lo === hi) {
      lo -= Math.abs(lo) * 0.1 || 1
      hi += Math.abs(hi) * 0.1 || 1
    }
    const ticks = niceTicks(lo, hi)
    const y0 = Math.min(ticks[0], lo)
    const y1 = Math.max(ticks[ticks.length - 1], hi)
    const t0 = Math.min(...ts)
    const t1 = Math.max(...ts)
    const x = (t: number) => (t1 === t0 ? (pad.l + W - pad.r) / 2 : pad.l + ((t - t0) / (t1 - t0)) * (W - pad.l - pad.r))
    const y = (v: number) => pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b)
    return { ts, x, y, ticks: ticks.filter((t) => t >= y0 && t <= y1), y0, y1 }
  }, [points, band, W, H, pad.l, pad.r, pad.t, pad.b])

  if (!points.length) return null
  const xy = points.map((p, i) => [g.x(g.ts[i]), g.y(p.v)] as const)
  const path = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  const bandY1 = band && band.hi !== null ? Math.max(pad.t, g.y(Math.min(band.hi, g.y1))) : pad.t
  const bandY2 = band && band.lo !== null ? Math.min(H - pad.b, g.y(Math.max(band.lo, g.y0))) : H - pad.b
  const showBand = band && bandY2 > bandY1 && !(band.hi !== null && band.hi < g.y0) && !(band.lo !== null && band.lo > g.y1)

  const pick = (clientX: number) => {
    const el = ref.current
    if (!el) return
    const px = clientX - el.getBoundingClientRect().left
    let best = 0
    let bd = Infinity
    xy.forEach(([x], i) => {
      const d = Math.abs(x - px)
      if (d < bd) {
        bd = d
        best = i
      }
    })
    setActive(best)
  }
  const a = active !== null && active < points.length ? active : null
  const tipLeft = a !== null ? Math.min(Math.max(xy[a][0] - 70, 0), W - 140) : 0

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: H }}>
      <svg
        width={W}
        height={H}
        role="img"
        aria-label={`${label} chart with ${points.length} readings`}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pick(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        style={{ touchAction: 'pan-y' }}
      >
        {showBand && <rect x={pad.l} y={bandY1} width={W - pad.l - pad.r} height={bandY2 - bandY1} fill="var(--chart-band)" style={{ opacity: "var(--chart-band-op)" }} />}
        {g.ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={g.y(t)} y2={g.y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
            <text x={pad.l - 8} y={g.y(t) + 4} textAnchor="end" fontSize={11} fill="var(--c-muted)">
              {fmtNum(t, 2)}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 6} fontSize={11} fill="var(--c-muted)">
          {fmtShort(points[0].t)}
        </text>
        {points.length > 1 && (
          <text x={W - pad.r} y={H - 6} fontSize={11} textAnchor="end" fill="var(--c-muted)">
            {fmtShort(points[points.length - 1].t)}
          </text>
        )}
        <path d={path} fill="none" stroke="var(--chart-line)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) =>
          points.length <= 60 || i === a ? <circle key={points[i].id} cx={x} cy={y} r={i === a ? 5.5 : 4} fill="var(--chart-line)" stroke="var(--c-surface)" strokeWidth={2} /> : null,
        )}
        {a !== null && <line x1={xy[a][0]} x2={xy[a][0]} y1={pad.t} y2={H - pad.b} stroke="var(--c-muted)" strokeDasharray="3 3" strokeWidth={1} />}
      </svg>
      {a !== null && (
        <div className="pointer-events-none absolute top-0 w-[140px] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-lg" style={{ left: tipLeft }}>
          <div className="font-semibold">
            {fmtNum(points[a].v, dec)} {unit}
          </div>
          <div className="text-muted">{fmtDateTime(points[a].t)}</div>
        </div>
      )}
    </div>
  )
}

export function Sparkline({ points, width = 96, height = 32 }: { points: Point[]; width?: number; height?: number }) {
  if (points.length < 2) return null
  const vs = points.map((p) => p.v)
  const lo = Math.min(...vs)
  const hi = Math.max(...vs)
  const x = (i: number) => 2 + (i / (points.length - 1)) * (width - 4)
  const y = (v: number) => 3 + (hi === lo ? 0.5 : 1 - (v - lo) / (hi - lo)) * (height - 6)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('')
  return (
    <svg width={width} height={height} aria-hidden>
      <path d={d} fill="none" stroke="var(--chart-line)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(vs[vs.length - 1])} r={3} fill="var(--chart-line)" />
    </svg>
  )
}

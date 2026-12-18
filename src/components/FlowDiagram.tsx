// Visual flow of a filtration system: source → stages → output.
// Vertical on phones, a wrapping row on wider screens.
import { ArrowDown, ArrowRight, Droplets, GlassWater } from 'lucide-react'
import { sourceType, tech } from '../lib/constants'
import type { FilterSystem, WaterSource } from '../lib/types'
import { Fragment } from 'react'

function Arrow() {
  return (
    <div className="flex items-center justify-center text-muted sm:px-1" aria-hidden>
      <ArrowDown size={18} className="my-0.5 sm:hidden" />
      <ArrowRight size={18} className="hidden sm:block" />
    </div>
  )
}

export function FlowDiagram({ system, source }: { system: FilterSystem; source?: WaterSource }) {
  return (
    <ol className="flex flex-col items-stretch sm:flex-row sm:flex-wrap sm:items-center" aria-label="System flow">
      <li className="flex items-center gap-3 rounded-xl border border-dashed border-line px-3 py-2.5 sm:py-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua-soft text-lg" aria-hidden>
          {source ? sourceType(source.type).emoji : <Droplets size={18} className="text-aqua" />}
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-wide text-muted">Inlet</span>
          <span className="block truncate text-sm font-medium">{source ? source.name : 'Raw water'}</span>
        </span>
      </li>
      {system.stages.map((s, i) => {
        const t = tech(s.tech)
        return (
          <Fragment key={s.id}>
            <Arrow />
            <li className="card-shadow flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 sm:py-2" style={{ borderLeft: `4px solid ${t.color}` }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: t.color }}>
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-muted">{t.short}</span>
                <span className="block truncate text-sm font-medium">{s.label || t.label}</span>
              </span>
            </li>
          </Fragment>
        )
      })}
      <Arrow />
      <li className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent-soft/60 px-3 py-2.5 sm:py-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-ink" aria-hidden>
          <GlassWater size={18} />
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-wide text-muted">Outlet</span>
          <span className="block text-sm font-medium">Treated water</span>
        </span>
      </li>
    </ol>
  )
}

/** Compact one-line version for list cards. */
export function FlowStrip({ system }: { system: FilterSystem }) {
  if (!system.stages.length) return <span className="text-xs text-muted">No stages yet</span>
  return (
    <span className="flex flex-wrap items-center gap-1">
      {system.stages.map((s, i) => {
        const t = tech(s.tech)
        return (
          <Fragment key={s.id}>
            {i > 0 && <ArrowRight size={12} className="text-muted" aria-hidden />}
            <span className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-white" style={{ background: t.color }}>
              {t.short}
            </span>
          </Fragment>
        )
      })}
    </span>
  )
}

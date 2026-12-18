import { AlertTriangle, CheckCircle2, Clock, AlertOctagon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { appearanceLabel, odorLabel, sourceType } from '../lib/constants'
import { fmtDateTime } from '../lib/date'
import { fmtParam } from '../lib/format'
import { STATUS_INFO, type Status } from '../lib/maintenance'
import { PARAM_INFO, rangeState, type Param } from '../lib/quality'
import { useSettings } from '../lib/store'
import type { Measurement, WaterSource } from '../lib/types'
import { cx } from '../lib/util'
import { Badge } from './ui'

const STATUS_ICON = { good: CheckCircle2, upcoming: Clock, due: AlertTriangle, overdue: AlertOctagon }
const STATUS_TONE = { good: 'good', upcoming: 'upcoming', due: 'warn', overdue: 'danger' } as const

export function StatusBadge({ status }: { status: Status }) {
  const Icon = STATUS_ICON[status]
  return (
    <Badge tone={STATUS_TONE[status]}>
      <Icon size={13} strokeWidth={2.4} />
      {STATUS_INFO[status].label}
    </Badge>
  )
}
export const statusTone = (s: Status) => STATUS_TONE[s]

export function SourceIcon({ source, size = 40 }: { source?: WaterSource; size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-aqua-soft" style={{ width: size, height: size, fontSize: size * 0.48 }} aria-hidden>
      {source ? sourceType(source.type).emoji : '💧'}
    </span>
  )
}

/** Small value chip with an in/out-of-reference marker (text + shape, never color alone). */
export function ParamChip({ m, p }: { m: Measurement; p: Param }) {
  const { tempUnit } = useSettings()
  if (m[p] === null) return null
  const st = rangeState(p, m[p])
  return (
    <span
      className={cx(
        'inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs',
        st === 'out' ? 'border-warn/40 bg-warn/10' : 'border-line bg-surface-2',
      )}
      title={st === 'out' ? 'Outside the reference range' : undefined}
    >
      <span className="text-muted">{PARAM_INFO[p].short}</span>
      <span className="font-semibold">{fmtParam(m, p, tempUnit)}</span>
      {st === 'out' && (
        <>
          <AlertTriangle size={12} className="text-warn" aria-hidden />
          <span className="sr-only">outside reference range</span>
        </>
      )}
    </span>
  )
}

export function MeasurementRow({ m, source, showSource = true }: { m: Measurement; source?: WaterSource; showSource?: boolean }) {
  const nav = useNavigate()
  const extra = [appearanceLabel(m.appearance), m.odor ? odorLabel(m.odor) : ''].filter(Boolean).join(' · ')
  return (
    <button type="button" onClick={() => nav(`/quality/r/${m.id}`)} className="flex w-full gap-3 px-4 py-3 text-left transition active:bg-surface-2">
      {showSource && <SourceIcon source={source} size={36} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] font-medium">{showSource ? (source?.name ?? 'Unknown source') : fmtDateTime(m.takenAt)}</span>
          {showSource && <span className="shrink-0 text-xs text-muted">{fmtDateTime(m.takenAt)}</span>}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {(['ph', 'tds', 'turbidity', 'temperature'] as Param[]).map((p) => (
            <ParamChip key={p} m={m} p={p} />
          ))}
        </span>
        {extra && <span className="mt-1 block truncate text-xs text-muted">{extra}</span>}
      </span>
    </button>
  )
}

// Water quality: measurement validation, reference ranges, statistics and period comparison.
// Reference ranges describe taste, appearance and treatment performance. They are never
// used to call water "safe".
import { addDays, daysBetween, nowLocal, parseDateTime, todayISO } from './date'
import { LIMITS } from './constants'
import type { Measurement, Odor, Appearance } from './types'
import { fmtNum } from './num'

export type Param = 'ph' | 'tds' | 'turbidity' | 'temperature'
export const PARAMS: Param[] = ['ph', 'tds', 'turbidity', 'temperature']

export interface ParamInfo {
  key: Param
  label: string
  short: string
  unit: string
  dec: number
  /** Reference band shown on charts; null when there is no general reference. */
  band: { lo: number | null; hi: number | null; label: string } | null
  refText: string
}

export const PARAM_INFO: Record<Param, ParamInfo> = {
  ph: {
    key: 'ph', label: 'pH', short: 'pH', unit: '', dec: 2,
    band: { lo: 6.5, hi: 8.5, label: '6.5–8.5' },
    refText: 'Many guidelines use 6.5–8.5 as a typical range for drinking water (US EPA secondary, non-health-based standard). Outside it, water may taste odd, corrode pipes or leave scale. pH alone says nothing about microbes or chemicals.',
  },
  tds: {
    key: 'tds', label: 'TDS', short: 'TDS', unit: 'mg/L', dec: 0,
    band: { lo: null, hi: 500, label: '≤ 500 mg/L' },
    refText: 'A common aesthetic reference is 500 mg/L or less (US EPA secondary standard). TDS is the total of all dissolved substances: it cannot tell you which ones are present, and low TDS does not mean the water is free of harmful substances or germs.',
  },
  turbidity: {
    key: 'turbidity', label: 'Turbidity', short: 'Turbidity', unit: 'NTU', dec: 2,
    band: { lo: null, hi: 1, label: '≤ 1 NTU' },
    refText: 'WHO advises that turbidity should ideally be below 1 NTU so that disinfection (chlorine, UV) works well. Around 4–5 NTU cloudiness becomes visible. Clear water can still contain harmful microorganisms and chemicals.',
  },
  temperature: {
    key: 'temperature', label: 'Temperature', short: 'Temp.', unit: '°C', dec: 1,
    band: null,
    refText: 'Temperature has no general reference range. It affects how meters read, how fast germs grow in stored water and how well some treatment steps (RO, chlorine) perform.',
  },
}

export type RangeState = 'in' | 'out' | 'none'
export function rangeState(p: Param, v: number | null): RangeState {
  const b = PARAM_INFO[p].band
  if (v === null || !b) return 'none'
  if (b.lo !== null && v < b.lo) return 'out'
  if (b.hi !== null && v > b.hi) return 'out'
  return 'in'
}

// ---------- form validation ----------

export interface MeasurementInput {
  sourceId: string
  takenAt: string
  ph: number | null
  tds: number | null
  turbidity: number | null
  temperatureC: number | null
  appearance: Appearance
  odor: Odor
  observations: string
}

export function validateMeasurement(m: MeasurementInput, invalid: Partial<Record<Param, boolean>> = {}): Record<string, string> {
  const e: Record<string, string> = {}
  if (!m.sourceId) e.sourceId = 'Choose a water source.'
  if (!m.takenAt || m.takenAt.length < 16) e.takenAt = 'Enter a date and time.'
  else if (m.takenAt > addMinutes(nowLocal(), 5)) e.takenAt = 'The time cannot be in the future.'
  const vals: Record<Param, number | null> = { ph: m.ph, tds: m.tds, turbidity: m.turbidity, temperature: m.temperatureC }
  for (const p of PARAMS) {
    const v = vals[p]
    if (invalid[p]) e[p] = 'Enter a number.'
    else if (v !== null) {
      const lim = LIMITS[p]
      if (Number.isNaN(v) || v < lim.min || v > lim.max) e[p] = `Must be between ${fmtNum(lim.min)} and ${fmtNum(lim.max)}${lim.unit ? ' ' + lim.unit : ''}.`
    }
  }
  const any = PARAMS.some((p) => vals[p] !== null && !Number.isNaN(vals[p])) || m.appearance || m.odor || m.observations.trim()
  if (!any && !Object.keys(e).some((k) => PARAMS.includes(k as Param))) e.form = 'Enter at least one value or observation.'
  return e
}

function addMinutes(local: string, n: number) {
  const d = parseDateTime(local)
  d.setMinutes(d.getMinutes() + n)
  const pad = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ---------- warnings ----------

/** Observations that warrant caution. Never returns a "safe" verdict. */
export function attentionNotes(m: Measurement): string[] {
  const out: string[] = []
  if (m.odor === 'sewage') out.push('A sewage odor can mean contamination with human or animal waste. Do not drink this water; use another source and arrange laboratory testing.')
  if (m.odor === 'chemical') out.push('A chemical or fuel odor can indicate contamination that household filters may not remove. Do not drink it until a laboratory test identifies the cause.')
  if (m.odor === 'rotten-egg') out.push('A rotten-egg smell usually comes from hydrogen sulfide or sulfur bacteria. It is often a nuisance, but have the source checked if it is new.')
  if (m.appearance === 'colored' || m.appearance === 'foamy') out.push('Unusual color, foam or an oily film can point to contamination. Avoid drinking it until the cause is known.')
  if (m.turbidity !== null && m.turbidity > 5) out.push('High turbidity makes disinfection (chlorine, UV, boiling preparation) less reliable. Settle or pre-filter cloudy water before treating it.')
  return out
}

// ---------- statistics ----------

export interface Point {
  t: string // takenAt
  v: number
  id: string
}

export function series(ms: Measurement[], p: Param): Point[] {
  return ms
    .filter((m) => m[p] !== null)
    .map((m) => ({ t: m.takenAt, v: m[p] as number, id: m.id }))
    .sort((a, b) => a.t.localeCompare(b.t))
}

export interface Stats {
  count: number
  avg: number | null
  min: number | null
  max: number | null
  latest: number | null
  first: number | null
}

export function stats(points: Point[]): Stats {
  if (!points.length) return { count: 0, avg: null, min: null, max: null, latest: null, first: null }
  let sum = 0
  let min = Infinity
  let max = -Infinity
  for (const p of points) {
    sum += p.v
    if (p.v < min) min = p.v
    if (p.v > max) max = p.v
  }
  return { count: points.length, avg: sum / points.length, min, max, latest: points[points.length - 1].v, first: points[0].v }
}

export type PeriodDays = 7 | 30 | 90 | 365 | 0
export const PERIODS: { value: PeriodDays; label: string }[] = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 365, label: '1 year' },
  { value: 0, label: 'All' },
]

/** Points whose date lies in the last `days` days including today (0 = all). */
export function inLastDays(points: Point[], days: PeriodDays, today = todayISO()): Point[] {
  if (!days) return points
  return points.filter((p) => {
    const d = daysBetween(p.t.slice(0, 10), today)
    return d >= 0 && d < days
  })
}

/** Current period vs the period of the same length right before it. */
export function comparePeriods(points: Point[], days: Exclude<PeriodDays, 0>, today = todayISO()) {
  const cur: Point[] = []
  const prev: Point[] = []
  for (const p of points) {
    const d = daysBetween(p.t.slice(0, 10), today)
    if (d >= 0 && d < days) cur.push(p)
    else if (d >= days && d < days * 2) prev.push(p)
  }
  const a = stats(cur)
  const b = stats(prev)
  return {
    current: a,
    previous: b,
    currentRange: [addDays(today, -(days - 1)), today] as const,
    previousRange: [addDays(today, -(days * 2 - 1)), addDays(today, -days)] as const,
    avgChange: a.avg !== null && b.avg !== null ? a.avg - b.avg : null,
  }
}

export function latestBySource(ms: Measurement[]): Map<string, Measurement> {
  const out = new Map<string, Measurement>()
  for (const m of ms) {
    const cur = out.get(m.sourceId)
    if (!cur || m.takenAt > cur.takenAt) out.set(m.sourceId, m)
  }
  return out
}

export const sortByTimeDesc = (ms: Measurement[]) => [...ms].sort((a, b) => b.takenAt.localeCompare(a.takenAt) || b.createdAt.localeCompare(a.createdAt))

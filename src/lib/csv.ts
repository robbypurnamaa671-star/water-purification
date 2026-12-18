import { appearanceLabel, maintKind, odorLabel, sourceType, tech } from './constants'
import { cToF, round } from './num'
import type { AppData, Settings } from './types'

type Cell = string | number | null | undefined

function cell(v: Cell): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : ''
  let s = v
  // Spreadsheet formula injection guard.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCSV(rows: Cell[][]): string {
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

export function measurementsCSV(d: AppData, s: Settings, sourceId = ''): string {
  const src = new Map(d.sources.map((x) => [x.id, x]))
  const ms = d.measurements.filter((m) => !sourceId || m.sourceId === sourceId).sort((a, b) => a.takenAt.localeCompare(b.takenAt))
  const tUnit = s.tempUnit === 'F' ? '°F' : '°C'
  return toCSV([
    ['Date', 'Time', 'Source', 'Source type', 'pH', 'TDS (mg/L)', 'Turbidity (NTU)', `Temperature (${tUnit})`, 'Appearance', 'Odor', 'Observations', 'Notes'],
    ...ms.map((m) => {
      const so = src.get(m.sourceId)
      const t = m.temperature === null ? null : s.tempUnit === 'F' ? round(cToF(m.temperature), 1) : m.temperature
      return [m.takenAt.slice(0, 10), m.takenAt.slice(11, 16), so?.name ?? '', so ? sourceType(so.type).label : '', m.ph, m.tds, m.turbidity, t, appearanceLabel(m.appearance), odorLabel(m.odor), m.observations, m.notes]
    }),
  ])
}

export function maintenanceCSV(d: AppData): string {
  const filters = new Map(d.filters.map((f) => [f.id, f]))
  const systems = new Map(d.systems.map((x) => [x.id, x]))
  const recs = [...d.maintenance].sort((a, b) => a.date.localeCompare(b.date))
  return toCSV([
    ['Date', 'Component', 'Type', 'System', 'Action', 'Next due', 'Notes'],
    ...recs.map((r) => {
      const f = filters.get(r.filterId)
      return [r.date, f?.name ?? '', f ? tech(f.tech).label : '', f ? (systems.get(f.systemId)?.name ?? '') : '', maintKind(r.kind), r.nextDueOn, r.notes]
    }),
  ])
}

export function componentsCSV(d: AppData): string {
  const systems = new Map(d.systems.map((x) => [x.id, x]))
  return toCSV([
    ['Component', 'Type', 'System', 'Installed / last replaced', 'Interval', 'Unit', 'Due date', 'Interval based on', 'Notes'],
    ...d.filters.map((f) => [f.name, tech(f.tech).label, systems.get(f.systemId)?.name ?? '', f.installedOn, f.intervalN, f.intervalUnit, f.dueOn, f.basis, f.notes]),
  ])
}

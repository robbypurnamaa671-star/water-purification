// Sanitizing of stored and imported data. Every record read from IndexedDB or a backup
// passes through here, so a damaged or hand-edited file cannot crash the app.
import { isISODate, isLocalDateTime, todayISO } from './date'
import { APPEARANCES, LIMITS, MAINT_KINDS, ODORS, SOURCE_TYPES, TECHS, TEXT_MAX } from './constants'
import type { AppData, IntervalUnit, FilterItem, FilterSystem, MaintenanceRecord, Measurement, Stage, WaterSource } from './types'
import { uid } from './util'

export const MAX_INTERVAL: Record<IntervalUnit, number> = { days: 3650, weeks: 520, months: 120 }

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max: number = TEXT_MAX.long) => (typeof v === 'string' ? v.slice(0, max) : '')
const oneOf = <T extends string>(v: unknown, list: { value: T }[], dflt: T): T => (list.some((x) => x.value === v) ? (v as T) : dflt)
const ts = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString())
function num(v: unknown, lim: { min: number; max: number }): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lim.min || v > lim.max) return null
  return v
}

export interface SanitizeResult {
  data: AppData
  dropped: number
}

export function sanitizeData(raw: unknown): SanitizeResult {
  const src: Raw = isObj(raw) ? raw : {}
  let dropped = 0
  const arr = (k: string) => (Array.isArray(src[k]) ? (src[k] as unknown[]) : [])
  const seen = new Set<string>()
  const idOk = (v: unknown) => {
    if (typeof v !== 'string' || !v || v.length > 64 || seen.has(v)) return false
    seen.add(v)
    return true
  }

  const sources: WaterSource[] = []
  for (const r of arr('sources')) {
    if (!isObj(r) || !idOk(r.id) || !str(r.name, TEXT_MAX.name).trim()) {
      dropped++
      continue
    }
    sources.push({
      id: r.id as string,
      name: str(r.name, TEXT_MAX.name).trim(),
      type: oneOf(r.type, SOURCE_TYPES, 'other'),
      location: str(r.location, TEXT_MAX.short),
      notes: str(r.notes),
      addedOn: isISODate(r.addedOn) ? r.addedOn : todayISO(),
      createdAt: ts(r.createdAt),
      updatedAt: ts(r.updatedAt),
    })
  }
  const sourceIds = new Set(sources.map((s) => s.id))

  const measurements: Measurement[] = []
  for (const r of arr('measurements')) {
    if (!isObj(r) || !idOk(r.id) || !sourceIds.has(r.sourceId as string) || !isLocalDateTime(r.takenAt)) {
      dropped++
      continue
    }
    measurements.push({
      id: r.id as string,
      sourceId: r.sourceId as string,
      takenAt: r.takenAt,
      ph: num(r.ph, LIMITS.ph),
      tds: num(r.tds, LIMITS.tds),
      turbidity: num(r.turbidity, LIMITS.turbidity),
      temperature: num(r.temperature, LIMITS.temperature),
      appearance: oneOf(r.appearance, APPEARANCES, ''),
      odor: oneOf(r.odor, ODORS, ''),
      observations: str(r.observations),
      notes: str(r.notes),
      createdAt: ts(r.createdAt),
      updatedAt: ts(r.updatedAt),
    })
  }

  const systems: FilterSystem[] = []
  for (const r of arr('systems')) {
    if (!isObj(r) || !idOk(r.id) || !str(r.name, TEXT_MAX.name).trim()) {
      dropped++
      continue
    }
    const stageIds = new Set<string>()
    const stages: Stage[] = (Array.isArray(r.stages) ? r.stages : []).filter(isObj).slice(0, 20).map((s) => {
      let id = typeof s.id === 'string' && s.id && !stageIds.has(s.id) ? s.id : uid()
      if (stageIds.has(id)) id = uid()
      stageIds.add(id)
      return { id, tech: oneOf(s.tech, TECHS, 'other'), label: str(s.label, TEXT_MAX.name), notes: str(s.notes, TEXT_MAX.short) }
    })
    systems.push({
      id: r.id as string,
      name: str(r.name, TEXT_MAX.name).trim(),
      sourceId: sourceIds.has(r.sourceId as string) ? (r.sourceId as string) : '',
      description: str(r.description, TEXT_MAX.short),
      notes: str(r.notes),
      installedOn: isISODate(r.installedOn) ? r.installedOn : '',
      active: r.active !== false,
      stages,
      createdAt: ts(r.createdAt),
      updatedAt: ts(r.updatedAt),
    })
  }
  const sysById = new Map(systems.map((s) => [s.id, s]))

  const filters: FilterItem[] = []
  for (const r of arr('filters')) {
    const n = isObj(r) ? Number(r.intervalN) : NaN
    const unit = isObj(r) && ['days', 'weeks', 'months'].includes(r.intervalUnit as string) ? (r.intervalUnit as IntervalUnit) : 'days'
    if (!isObj(r) || !idOk(r.id) || !str(r.name, TEXT_MAX.name).trim() || !isISODate(r.installedOn) || !isISODate(r.dueOn) || !Number.isInteger(n) || n < 1 || n > MAX_INTERVAL[unit]) {
      dropped++
      continue
    }
    const sys = sysById.get(r.systemId as string)
    filters.push({
      id: r.id as string,
      name: str(r.name, TEXT_MAX.name).trim(),
      tech: oneOf(r.tech, TECHS, 'other'),
      systemId: sys ? sys.id : '',
      stageId: sys && sys.stages.some((s) => s.id === r.stageId) ? (r.stageId as string) : '',
      installedOn: r.installedOn,
      intervalN: n,
      intervalUnit: unit,
      dueOn: r.dueOn,
      basis: str(r.basis, TEXT_MAX.short),
      notes: str(r.notes),
      createdAt: ts(r.createdAt),
      updatedAt: ts(r.updatedAt),
    })
  }
  const filterIds = new Set(filters.map((f) => f.id))

  const maintenance: MaintenanceRecord[] = []
  for (const r of arr('maintenance')) {
    if (!isObj(r) || !idOk(r.id) || !filterIds.has(r.filterId as string) || !isISODate(r.date)) {
      dropped++
      continue
    }
    maintenance.push({
      id: r.id as string,
      filterId: r.filterId as string,
      date: r.date,
      kind: oneOf(r.kind, MAINT_KINDS, 'other'),
      notes: str(r.notes),
      nextDueOn: isISODate(r.nextDueOn) ? r.nextDueOn : '',
      createdAt: ts(r.createdAt),
    })
  }

  return { data: { sources, measurements, systems, filters, maintenance }, dropped }
}

// ---------- backup file ----------

export const BACKUP_APP = 'water-purification'
export const BACKUP_VERSION = 1

export function makeBackup(data: AppData) {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data }, null, 2)
}

export class BackupError extends Error {}

export function parseBackup(text: string): SanitizeResult & { exportedAt: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('This file is not valid JSON.')
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP || !isObj(raw.data)) throw new BackupError('This is not a Water Purification backup file.')
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) throw new BackupError('This backup was made by a newer version of the app. Update the app first.')
  const res = sanitizeData(raw.data)
  return { ...res, exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '' }
}

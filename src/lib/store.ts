// App state: loaded from IndexedDB once at start-up, kept in memory, and written
// through on every change. Settings live in localStorage.
import { useSyncExternalStore } from 'react'
import { batch, emptyData, loadAll, replaceAll, saveSnapshot } from './db'
import { toast } from './toast'
import type { AppData, Collection, FilterItem, FilterSystem, MaintenanceRecord, Measurement, Settings, WaterSource } from './types'
import { sanitizeData } from './validate'
import { nowISO } from './util'

const SETTINGS_KEY = 'water-purification:settings'
const DEFAULT_SETTINGS: Settings = { theme: 'system', tempUnit: 'C', upcomingDays: 14, onboarded: false }

let data: AppData = emptyData()
let settings: Settings = DEFAULT_SETTINGS
let storageError = false
export let startupDropped = 0

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

function readSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    const s = { ...DEFAULT_SETTINGS }
    if (['system', 'light', 'dark'].includes(raw.theme)) s.theme = raw.theme
    if (raw.tempUnit === 'F') s.tempUnit = 'F'
    if (Number.isInteger(raw.upcomingDays) && raw.upcomingDays >= 1 && raw.upcomingDays <= 90) s.upcomingDays = raw.upcomingDays
    s.onboarded = raw.onboarded === true
    return s
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export async function initStore() {
  settings = readSettings()
  const raw = await loadAll()
  const res = sanitizeData(raw)
  data = res.data
  startupDropped = res.dropped
  // Ask the browser/WebView not to evict our storage under pressure (no-op where unsupported).
  navigator.storage?.persist?.().catch(() => {})
}

export const getData = () => data
export const getSettings = () => settings
export const useData = () => useSyncExternalStore(subscribe, () => data)
export const useSettings = () => useSyncExternalStore(subscribe, () => settings)
export const useStorageError = () => useSyncExternalStore(subscribe, () => storageError)

export function setSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* settings are non-critical */
  }
  emit()
}

type Op = { c: Collection; put?: object[]; del?: string[] }

/** Apply ops to memory immediately, then persist them as one transaction. */
function commit(ops: Op[]): Promise<boolean> {
  const next = { ...data }
  for (const o of ops) {
    const list = next[o.c] as { id: string }[]
    const del = new Set(o.del ?? [])
    const put = new Map(((o.put ?? []) as { id: string }[]).map((r) => [r.id, r]))
    const updated = list.filter((r) => !del.has(r.id)).map((r) => put.get(r.id) ?? r)
    for (const [id, r] of put) if (!list.some((x) => x.id === id)) updated.push(r)
    ;(next as Record<Collection, unknown>)[o.c] = updated
  }
  data = next
  emit()
  return batch(ops).then(
    () => {
      if (storageError) {
        storageError = false
        emit()
      }
      return true
    },
    () => {
      storageError = true
      emit()
      toast('Could not save to device storage. Export a backup from Reports.', 'error')
      return false
    },
  )
}

const stamp = <T extends { createdAt: string; updatedAt: string }>(r: T): T => {
  const exists = r.createdAt && r.createdAt !== ''
  const now = nowISO()
  return { ...r, createdAt: exists ? r.createdAt : now, updatedAt: now }
}

// ---------- sources ----------
export const saveSource = (s: WaterSource) => commit([{ c: 'sources', put: [stamp(s)] }])

/** Deleting a source deletes its measurements and unlinks systems. */
export function deleteSource(id: string) {
  const ms = data.measurements.filter((m) => m.sourceId === id).map((m) => m.id)
  const sys = data.systems.filter((s) => s.sourceId === id).map((s) => ({ ...s, sourceId: '' }))
  return commit([
    { c: 'measurements', del: ms },
    { c: 'systems', put: sys },
    { c: 'sources', del: [id] },
  ])
}

// ---------- measurements ----------
export const saveMeasurement = (m: Measurement) => commit([{ c: 'measurements', put: [stamp(m)] }])
export const deleteMeasurement = (id: string) => commit([{ c: 'measurements', del: [id] }])

// ---------- systems ----------
export function saveSystem(s: FilterSystem) {
  // Filters linked to a stage that no longer exists keep the system link but lose the stage link.
  const ids = new Set(s.stages.map((x) => x.id))
  const orphans = data.filters.filter((f) => f.systemId === s.id && f.stageId && !ids.has(f.stageId)).map((f) => ({ ...f, stageId: '' }))
  return commit([
    { c: 'systems', put: [stamp(s)] },
    { c: 'filters', put: orphans },
  ])
}

export function deleteSystem(id: string) {
  const fs = data.filters.filter((f) => f.systemId === id).map((f) => ({ ...f, systemId: '', stageId: '' }))
  return commit([
    { c: 'filters', put: fs },
    { c: 'systems', del: [id] },
  ])
}

// ---------- filters & maintenance ----------
export const saveFilter = (f: FilterItem) => commit([{ c: 'filters', put: [stamp(f)] }])

export function deleteFilter(id: string) {
  const recs = data.maintenance.filter((m) => m.filterId === id).map((m) => m.id)
  return commit([
    { c: 'maintenance', del: recs },
    { c: 'filters', del: [id] },
  ])
}

/** Record completed maintenance and, when nextDueOn is given, start the next cycle. */
export function completeMaintenance(rec: MaintenanceRecord) {
  const f = data.filters.find((x) => x.id === rec.filterId)
  if (!f) return Promise.resolve(false)
  const ops: Op[] = [{ c: 'maintenance', put: [{ ...rec, createdAt: rec.createdAt || nowISO() }] }]
  if (rec.nextDueOn) {
    const nf = { ...f, dueOn: rec.nextDueOn, installedOn: rec.kind === 'replacement' ? rec.date : f.installedOn, updatedAt: nowISO() }
    ops.push({ c: 'filters', put: [nf] })
  }
  return commit(ops)
}

/** Deleting a history entry never changes the current schedule. */
export const deleteMaintenance = (id: string) => commit([{ c: 'maintenance', del: [id] }])

// ---------- whole-database operations ----------
export async function restoreData(next: AppData, reason: string) {
  await saveSnapshot(reason, data).catch(() => {})
  const prev = data
  data = next
  emit()
  try {
    await replaceAll(next)
    return true
  } catch {
    data = prev
    emit()
    return false
  }
}

export const clearAllData = () => restoreData(emptyData(), 'Before clearing all data')

/** Put a history entry back exactly as it was (undo). */
export const putMaintenance = (r: MaintenanceRecord) => commit([{ c: 'maintenance', put: [r] }])

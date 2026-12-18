// Maintenance status. Each filter has its own interval and due date, set by the user
// from the manufacturer's instructions, actual water use and local water conditions.
import { addDays, addMonths, daysBetween, todayISO } from './date'
import type { FilterItem, IntervalUnit, MaintenanceRecord } from './types'
import { clamp } from './util'

export type Status = 'good' | 'upcoming' | 'due' | 'overdue'

/** Within this many days (including today) a task counts as Due. */
export const DUE_DAYS = 3

export const STATUS_INFO: Record<Status, { label: string; order: number; help: string }> = {
  overdue: { label: 'Overdue', order: 0, help: 'The due date has passed.' },
  due: { label: 'Due', order: 1, help: `Due today or within ${DUE_DAYS} days.` },
  upcoming: { label: 'Upcoming', order: 2, help: 'Due within your reminder window.' },
  good: { label: 'Good', order: 3, help: 'Not due for a while.' },
}

export function daysLeft(f: FilterItem, today = todayISO()) {
  return daysBetween(today, f.dueOn)
}

export function filterStatus(f: FilterItem, upcomingDays: number, today = todayISO()): Status {
  const d = daysLeft(f, today)
  if (d < 0) return 'overdue'
  if (d <= DUE_DAYS) return 'due'
  if (d <= upcomingDays) return 'upcoming'
  return 'good'
}

/** Start of the current cycle: the latest service that set the schedule, else installation. */
export function cycleStart(f: FilterItem, history: MaintenanceRecord[]): string {
  let start = f.installedOn
  for (const r of history) if (r.filterId === f.id && r.nextDueOn && r.date > start) start = r.date
  return start
}

/** 0–100: how much of the current cycle has passed. */
export function cycleProgress(f: FilterItem, history: MaintenanceRecord[], today = todayISO()): number {
  const start = cycleStart(f, history)
  const total = daysBetween(start, f.dueOn)
  if (total <= 0) return 100
  return clamp(Math.round((daysBetween(start, today) / total) * 100), 0, 100)
}

export function nextDue(from: string, n: number, unit: IntervalUnit): string {
  if (unit === 'months') return addMonths(from, n)
  return addDays(from, unit === 'weeks' ? n * 7 : n)
}

const UNIT_WORD: Record<IntervalUnit, [string, string]> = { days: ['day', 'days'], weeks: ['week', 'weeks'], months: ['month', 'months'] }

export function fmtInterval(n: number, unit: IntervalUnit): string {
  if (unit === 'months' && n === 12) return 'every year'
  return n === 1 ? `every ${UNIT_WORD[unit][0]}` : `every ${n} ${UNIT_WORD[unit][1]}`
}

export function sortByUrgency(fs: FilterItem[]) {
  return [...fs].sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.name.localeCompare(b.name))
}

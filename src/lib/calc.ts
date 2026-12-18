// Calculators. Pure functions so the maths is unit-tested; every result is an estimate
// and the UI shows the formula and assumptions next to it.
import { addDays, daysBetween } from './date'
import { L_PER_US_GALLON } from './num'

// ---------- 1. water usage ----------
export interface UsageItem {
  id: string
  name: string
  amount: number | null
  unit: 'L' | 'mL'
  timesPerDay: number | null
}
export const DAYS_PER_MONTH = 30

export function waterUsage(items: UsageItem[], people: number) {
  const rows = items.map((i) => {
    const litres = i.amount === null || i.timesPerDay === null ? 0 : (i.unit === 'mL' ? i.amount / 1000 : i.amount) * i.timesPerDay
    return { id: i.id, perPerson: litres, total: litres * people }
  })
  const daily = rows.reduce((s, r) => s + r.total, 0)
  return { rows, daily, weekly: daily * 7, monthly: daily * DAYS_PER_MONTH, yearly: daily * 365 }
}

// ---------- 2. filtration capacity ----------
export function filtrationCapacity(o: { ratedL: number; usedL: number; dailyL: number; today: string }) {
  const remaining = Math.max(0, o.ratedL - o.usedL)
  const usedPct = o.ratedL > 0 ? Math.min(100, (o.usedL / o.ratedL) * 100) : 0
  const daysRemaining = o.dailyL > 0 ? remaining / o.dailyL : Infinity
  const totalDays = o.dailyL > 0 ? o.ratedL / o.dailyL : Infinity
  return {
    remaining,
    usedPct,
    daysRemaining,
    totalDays,
    // Whole days only: the capacity runs out during the day after the last full day.
    endDate: Number.isFinite(daysRemaining) ? addDays(o.today, Math.floor(daysRemaining)) : '',
  }
}

/** Litres used so far when only the installation date is known. */
export function usedSince(installedOn: string, dailyL: number, today: string) {
  return Math.max(0, daysBetween(installedOn, today)) * dailyL
}

// ---------- 3. RO production ----------
export type RateUnit = 'Lh' | 'Lday' | 'gpd'
export const RATE_UNITS: { value: RateUnit; label: string }[] = [
  { value: 'gpd', label: 'GPD (US gal/day)' },
  { value: 'Lday', label: 'L/day' },
  { value: 'Lh', label: 'L/hour' },
]

export function ratePerHourL(v: number, unit: RateUnit) {
  if (unit === 'Lh') return v
  if (unit === 'Lday') return v / 24
  return (v * L_PER_US_GALLON) / 24
}

export function roProduction(o: { rate: number; unit: RateUnit; hours: number; recoveryPct: number; performancePct: number }) {
  const perHour = ratePerHourL(o.rate, o.unit) * (o.performancePct / 100)
  const product = perHour * o.hours
  const r = o.recoveryPct / 100
  const feed = r > 0 ? product / r : 0
  const waste = feed - product
  return { perHour, product, waste, feed, wastePerLitre: r > 0 ? (1 - r) / r : 0, weekly: product * 7, monthly: product * DAYS_PER_MONTH }
}

// ---------- 4. storage ----------
export function storageNeed(o: { dailyL: number; days: number; marginPct: number; containerL: number | null }) {
  const base = o.dailyL * o.days
  const required = base * (1 + o.marginPct / 100)
  return {
    base,
    required,
    gallons: required / L_PER_US_GALLON,
    m3: required / 1000,
    containers: o.containerL && o.containerL > 0 ? Math.ceil(required / o.containerL - 1e-9) : null,
  }
}

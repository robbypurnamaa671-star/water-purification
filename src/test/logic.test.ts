import { describe, expect, it } from 'vitest'
import { filtrationCapacity, roProduction, storageNeed, usedSince, waterUsage, ratePerHourL } from '../lib/calc'
import { addDays, addMonths, daysBetween, isISODate, isLocalDateTime } from '../lib/date'
import { cycleProgress, filterStatus, fmtInterval, nextDue } from '../lib/maintenance'
import { cToF, fToC, parseNum, round } from '../lib/num'
import { comparePeriods, inLastDays, rangeState, stats, validateMeasurement, attentionNotes, type Point } from '../lib/quality'
import { systemHints } from '../lib/systems'
import type { FilterItem, FilterSystem, Measurement } from '../lib/types'
import { toCSV } from '../lib/csv'

const filter = (p: Partial<FilterItem> = {}): FilterItem => ({
  id: 'f1', name: 'Sediment', tech: 'sediment', systemId: '', stageId: '', installedOn: '2026-01-01', intervalN: 6, intervalUnit: 'months', dueOn: '2026-07-01', basis: '', notes: '', createdAt: '', updatedAt: '', ...p,
})

describe('dates', () => {
  it('adds days and months on calendar dates', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-08-15', 6)).toBe('2027-02-15')
    expect(daysBetween('2026-03-01', '2026-03-31')).toBe(30)
  })
  it('validates formats', () => {
    expect(isISODate('2026-02-30')).toBe(false)
    expect(isISODate('2026-02-28')).toBe(true)
    expect(isLocalDateTime('2026-02-28T23:59')).toBe(true)
    expect(isLocalDateTime('2026-02-28T24:00')).toBe(false)
  })
})

describe('numbers', () => {
  it('parses decimal comma and dot', () => {
    expect(parseNum('7,25')).toBe(7.25)
    expect(parseNum(' 7.25 ')).toBe(7.25)
    expect(parseNum('1,234.5')).toBe(1234.5)
    expect(parseNum('')).toBeNull()
    expect(parseNum('abc')).toBeNaN()
    expect(parseNum('-3.5')).toBe(-3.5)
  })
  it('converts temperature', () => {
    expect(cToF(100)).toBe(212)
    expect(round(fToC(77), 2)).toBe(25)
  })
})

describe('calculators', () => {
  it('water usage', () => {
    const r = waterUsage(
      [
        { id: 'a', name: 'Drink', amount: 250, unit: 'mL', timesPerDay: 8 },
        { id: 'b', name: 'Cook', amount: 1.5, unit: 'L', timesPerDay: 2 },
      ],
      4,
    )
    expect(r.daily).toBeCloseTo(20) // (2 + 3) × 4
    expect(r.weekly).toBeCloseTo(140)
    expect(r.monthly).toBeCloseTo(600)
  })
  it('filtration capacity', () => {
    const r = filtrationCapacity({ ratedL: 3800, usedL: 1000, dailyL: 20, today: '2026-01-01' })
    expect(r.remaining).toBe(2800)
    expect(r.daysRemaining).toBe(140)
    expect(r.totalDays).toBe(190)
    expect(r.endDate).toBe('2026-05-21')
    expect(filtrationCapacity({ ratedL: 100, usedL: 150, dailyL: 10, today: '2026-01-01' }).remaining).toBe(0)
    expect(usedSince('2026-01-01', 20, '2026-01-11')).toBe(200)
  })
  it('RO production and waste', () => {
    expect(ratePerHourL(24, 'Lday')).toBe(1)
    const r = roProduction({ rate: 75, unit: 'gpd', hours: 24, recoveryPct: 25, performancePct: 100 })
    expect(r.product).toBeCloseTo(75 * 3.785411784, 6)
    expect(r.feed).toBeCloseTo(r.product * 4, 6)
    expect(r.waste).toBeCloseTo(r.product * 3, 6)
    expect(r.wastePerLitre).toBeCloseTo(3)
    const half = roProduction({ rate: 10, unit: 'Lh', hours: 2, recoveryPct: 50, performancePct: 80 })
    expect(half.product).toBeCloseTo(16)
    expect(half.waste).toBeCloseTo(16)
  })
  it('storage', () => {
    const r = storageNeed({ dailyL: 20, days: 3, marginPct: 10, containerL: 19 })
    expect(r.base).toBe(60)
    expect(r.required).toBeCloseTo(66)
    expect(r.containers).toBe(4)
    expect(storageNeed({ dailyL: 10, days: 2, marginPct: 0, containerL: 10 }).containers).toBe(2)
  })
})

describe('maintenance', () => {
  it('status categories', () => {
    const f = filter({ dueOn: '2026-07-01' })
    expect(filterStatus(f, 14, '2026-07-02')).toBe('overdue')
    expect(filterStatus(f, 14, '2026-07-01')).toBe('due')
    expect(filterStatus(f, 14, '2026-06-28')).toBe('due')
    expect(filterStatus(f, 14, '2026-06-27')).toBe('upcoming')
    expect(filterStatus(f, 14, '2026-06-17')).toBe('upcoming')
    expect(filterStatus(f, 14, '2026-06-16')).toBe('good')
  })
  it('next due and labels', () => {
    expect(nextDue('2026-01-31', 1, 'months')).toBe('2026-02-28')
    expect(nextDue('2026-01-01', 2, 'weeks')).toBe('2026-01-15')
    expect(fmtInterval(12, 'months')).toBe('every year')
    expect(fmtInterval(1, 'weeks')).toBe('every week')
  })
  it('cycle progress uses the latest schedule-setting service', () => {
    const f = filter({ installedOn: '2026-01-01', dueOn: '2026-01-11' })
    expect(cycleProgress(f, [], '2026-01-06')).toBe(50)
    const hist = [{ id: 'm', filterId: 'f1', date: '2026-01-05', kind: 'replacement' as const, notes: '', nextDueOn: '2026-01-11', createdAt: '' }]
    expect(cycleProgress(f, hist, '2026-01-08')).toBe(50)
  })
})

describe('quality', () => {
  const pts: Point[] = [
    { t: '2026-03-01T08:00', v: 100, id: 'a' },
    { t: '2026-03-20T08:00', v: 200, id: 'b' },
    { t: '2026-03-25T08:00', v: 300, id: 'c' },
  ]
  it('stats', () => {
    expect(stats(pts)).toMatchObject({ count: 3, avg: 200, min: 100, max: 300, latest: 300, first: 100 })
    expect(stats([]).avg).toBeNull()
  })
  it('periods include today and exclude the future', () => {
    expect(inLastDays(pts, 7, '2026-03-25').map((p) => p.id)).toEqual(['b', 'c'])
    const c = comparePeriods(pts, 7, '2026-03-25')
    expect(c.current.count).toBe(2)
    const c30 = comparePeriods(pts, 14, '2026-03-28')
    expect(c30.current.avg).toBe(250)
    expect(c30.previous.avg).toBe(100) // 1 Mar is 27 days back: in the previous 14-day window
  })
  it('reference ranges never say safe', () => {
    expect(rangeState('ph', 7)).toBe('in')
    expect(rangeState('ph', 9)).toBe('out')
    expect(rangeState('tds', 600)).toBe('out')
    expect(rangeState('temperature', 50)).toBe('none')
  })
  it('validates measurement input', () => {
    const base = { sourceId: 's', takenAt: '2026-01-01T10:00', ph: null, tds: null, turbidity: null, temperatureC: null, appearance: '' as const, odor: '' as const, observations: '' }
    expect(validateMeasurement(base).form).toBeTruthy()
    expect(validateMeasurement({ ...base, ph: 15 }).ph).toBeTruthy()
    expect(validateMeasurement({ ...base, ph: 7 })).toEqual({})
    expect(validateMeasurement({ ...base, sourceId: '', ph: 7 }).sourceId).toBeTruthy()
    expect(validateMeasurement({ ...base, takenAt: '2999-01-01T00:00', ph: 7 }).takenAt).toBeTruthy()
    expect(validateMeasurement({ ...base, observations: 'brown after rain' })).toEqual({})
  })
  it('flags dangerous observations', () => {
    const m = { odor: 'sewage', appearance: '', turbidity: null } as unknown as Measurement
    expect(attentionNotes(m)[0]).toMatch(/Do not drink/)
  })
})

describe('system hints', () => {
  const sys = (techs: FilterSystem['stages'][number]['tech'][]): FilterSystem => ({
    id: 's', name: 'x', sourceId: '', description: '', notes: '', installedOn: '', active: true, createdAt: '', updatedAt: '',
    stages: techs.map((t, i) => ({ id: String(i), tech: t, label: '', notes: '' })),
  })
  it('suggests pre-filters for RO and UV', () => {
    const h = systemHints(sys(['ro', 'uv']))
    expect(h.some((x) => /sediment pre-filter/.test(x.text))).toBe(true)
    expect(h.some((x) => /carbon pre-filter/.test(x.text))).toBe(true)
  })
  it('a typical 5-stage layout has no ordering hints', () => {
    expect(systemHints(sys(['sediment', 'carbon', 'ro', 'carbon', 'uv']))).toEqual([])
  })
  it('warns about untreated sources without a microbial barrier', () => {
    expect(systemHints(sys(['sediment', 'carbon']), 'well')[0].tone).toBe('warn')
  })
})

describe('csv', () => {
  it('quotes and guards formulas', () => {
    expect(toCSV([['a,b', '=SUM(A1)', 'say "hi"', -5, null]])).toBe('\uFEFF"a,b",\'=SUM(A1),"say ""hi""",-5,\r\n')
  })
})

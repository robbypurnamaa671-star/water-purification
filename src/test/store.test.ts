// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

async function fresh() {
  vi.resetModules()
  const store = await import('../lib/store')
  await store.initStore()
  return store
}

const src = { id: 's1', name: 'Kitchen tap', type: 'tap' as const, location: '', notes: '', addedOn: '2026-01-01', createdAt: '', updatedAt: '' }
const meas = (id: string, tds: number) => ({
  id, sourceId: 's1', takenAt: '2026-01-02T08:00', ph: 7.1, tds, turbidity: null, temperature: 24, appearance: 'clear' as const, odor: 'none' as const, observations: '', notes: '', createdAt: '', updatedAt: '',
})

describe('store + IndexedDB', () => {
  beforeEach(async () => {
    localStorage.clear()
    await new Promise<void>((r) => {
      const req = indexedDB.deleteDatabase('water-purification')
      req.onsuccess = req.onerror = req.onblocked = () => r()
    })
  })

  it('persists records across a restart', async () => {
    let s = await fresh()
    await s.saveSource(src)
    await s.saveMeasurement(meas('m1', 120))
    await s.saveMeasurement(meas('m2', 130))
    await s.saveMeasurement({ ...meas('m2', 150), createdAt: s.getData().measurements[1].createdAt })
    // close the connection so the next "app start" opens it again
    ;(await (await import('../lib/db')).openDB()).close()
    s = await fresh()
    const d = s.getData()
    expect(d.sources).toHaveLength(1)
    expect(d.measurements.map((m) => m.tds).sort()).toEqual([120, 150])
    expect(d.measurements[0].createdAt).not.toBe('')
  })

  it('cascades deletes and keeps systems', async () => {
    const s = await fresh()
    await s.saveSource(src)
    await s.saveMeasurement(meas('m1', 120))
    await s.saveSystem({ id: 'y', name: 'RO', sourceId: 's1', description: '', notes: '', installedOn: '', active: true, stages: [{ id: 'st', tech: 'ro', label: '', notes: '' }], createdAt: '', updatedAt: '' })
    await s.saveFilter({ id: 'f', name: 'Membrane', tech: 'ro', systemId: 'y', stageId: 'st', installedOn: '2026-01-01', intervalN: 2, intervalUnit: 'months', dueOn: '2026-03-01', basis: '', notes: '', createdAt: '', updatedAt: '' })
    await s.completeMaintenance({ id: 'r', filterId: 'f', date: '2026-02-01', kind: 'replacement', notes: '', nextDueOn: '2026-04-01', createdAt: '' })
    expect(s.getData().filters[0].dueOn).toBe('2026-04-01')
    expect(s.getData().filters[0].installedOn).toBe('2026-02-01')
    await s.deleteSource('s1')
    expect(s.getData().measurements).toHaveLength(0)
    expect(s.getData().systems[0].sourceId).toBe('')
    await s.deleteSystem('y')
    expect(s.getData().filters[0].systemId).toBe('')
    await s.deleteFilter('f')
    expect(s.getData().maintenance).toHaveLength(0)
  })

  it('backup round-trip, restore and clear with safety copies', async () => {
    const s = await fresh()
    const v = await import('../lib/validate')
    const db = await import('../lib/db')
    await s.saveSource(src)
    await s.saveMeasurement(meas('m1', 120))
    const json = v.makeBackup(s.getData())
    await s.clearAllData()
    expect(s.getData().measurements).toHaveLength(0)
    const parsed = v.parseBackup(json)
    expect(parsed.dropped).toBe(0)
    await s.restoreData(parsed.data, 'test')
    expect(s.getData().measurements[0].tds).toBe(120)
    const snaps = await db.listSnapshots()
    expect(snaps.length).toBe(2)
    expect(() => v.parseBackup('{"app":"other"}')).toThrow(v.BackupError)
    expect(() => v.parseBackup('not json')).toThrow(v.BackupError)
  })

  it('sanitizes damaged data', async () => {
    const v = await import('../lib/validate')
    const r = v.sanitizeData({
      sources: [src, { id: 's1', name: 'dup' }, { id: 'x' }],
      measurements: [meas('m1', 120), { ...meas('m2', 5), sourceId: 'missing' }, { ...meas('m3', 5), ph: 99, takenAt: '2026-01-02T08:00' }],
      filters: [{ id: 'f', name: 'A', installedOn: '2026-01-01', dueOn: '2026-02-01', intervalN: 0, intervalUnit: 'months' }],
    })
    expect(r.data.sources).toHaveLength(1)
    expect(r.data.measurements.map((m) => m.id)).toEqual(['m1', 'm3'])
    expect(r.data.measurements[1].ph).toBeNull()
    expect(r.data.filters).toHaveLength(0)
    expect(r.dropped).toBe(4)
  })
})

import { DatabaseBackup, Download, FileSpreadsheet, History, Share2, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { StatusBadge } from '../components/bits'
import { Button, Card, Chip, Notice, Page, Section, Select, confirmDialog } from '../components/ui'
import { maintKind } from '../lib/constants'
import { componentsCSV, maintenanceCSV, measurementsCSV } from '../lib/csv'
import { daysBetween, fmtDate, todayISO } from '../lib/date'
import { deleteSnapshot, listSnapshots, type Snapshot } from '../lib/db'
import { paramUnit } from '../lib/format'
import { filterStatus, type Status } from '../lib/maintenance'
import { cToF, fmtNum } from '../lib/num'
import { PARAM_INFO, PARAMS, PERIODS, inLastDays, series, stats, type PeriodDays } from '../lib/quality'
import { exportFile, readFileText, shareText } from '../lib/share'
import { clearAllData, getData, restoreData, useData, useSettings } from '../lib/store'
import { toast } from '../lib/toast'
import { COLLECTIONS, type AppData } from '../lib/types'
import { BackupError, makeBackup, parseBackup, sanitizeData } from '../lib/validate'

const stampName = () => todayISO()
const countText = (d: Pick<AppData, 'sources' | 'measurements' | 'systems' | 'filters' | 'maintenance'>) =>
  `${d.sources.length} sources, ${d.measurements.length} measurements, ${d.systems.length} systems, ${d.filters.length} components, ${d.maintenance.length} maintenance records`

export default function Reports() {
  const d = useData()
  const settings = useSettings()
  const [sourceId, setSourceId] = useState('')
  const [period, setPeriod] = useState<PeriodDays>(30)
  const fileRef = useRef<HTMLInputElement>(null)
  const [snaps, setSnaps] = useState<Snapshot[]>([])
  const refreshSnaps = () => listSnapshots().then(setSnaps, () => setSnaps([]))
  useEffect(() => {
    refreshSnaps()
  }, [])
  const today = todayISO()

  // ---------- measurement summary ----------
  const ms = useMemo(() => d.measurements.filter((m) => !sourceId || m.sourceId === sourceId), [d.measurements, sourceId])
  const summary = PARAMS.map((p) => {
    let pts = inLastDays(series(ms, p), period)
    if (p === 'temperature' && settings.tempUnit === 'F') pts = pts.map((x) => ({ ...x, v: cToF(x.v) }))
    return { p, s: stats(pts) }
  })
  const periodCount = ms.filter((m) => !period || (daysBetween(m.takenAt.slice(0, 10), today) >= 0 && daysBetween(m.takenAt.slice(0, 10), today) < period)).length
  const srcName = sourceId ? (d.sources.find((s) => s.id === sourceId)?.name ?? '') : 'All sources'
  const periodLabel = PERIODS.find((x) => x.value === period)?.label ?? ''

  // ---------- maintenance summary ----------
  const statusCounts = d.filters.reduce(
    (acc, f) => {
      acc[filterStatus(f, settings.upcomingDays, today)]++
      return acc
    },
    { overdue: 0, due: 0, upcoming: 0, good: 0 } as Record<Status, number>,
  )
  const done90 = d.maintenance.filter((r) => daysBetween(r.date, today) < 90 && daysBetween(r.date, today) >= 0)

  const summaryText = () => {
    const lines = [`Water quality summary: ${srcName}, last ${periodLabel.toLowerCase()} (to ${fmtDate(today)})`, `${periodCount} measurement record(s)`]
    for (const { p, s } of summary) {
      if (!s.count) continue
      const u = paramUnit(p, settings.tempUnit)
      const dec = PARAM_INFO[p].dec
      lines.push(`${PARAM_INFO[p].label}${u ? ` (${u})` : ''}: avg ${fmtNum(s.avg, dec)}, min ${fmtNum(s.min, dec)}, max ${fmtNum(s.max, dec)}, n=${s.count}`)
    }
    lines.push('', `Maintenance: ${statusCounts.overdue} overdue, ${statusCounts.due} due, ${statusCounts.upcoming} upcoming, ${statusCounts.good} good`)
    lines.push('', 'Home readings cannot show whether water is safe to drink. Use a certified laboratory for that.')
    return lines.join('\n')
  }

  // ---------- export / backup ----------
  const doExport = async (name: string, content: string, mime: string) => {
    try {
      toast(await exportFile(name, content, mime))
    } catch {
      toast('Export failed. Check storage space and try again.', 'error')
    }
  }

  const onRestoreFile = async (file: File) => {
    let parsed
    try {
      parsed = parseBackup(await readFileText(file))
    } catch (e) {
      toast(e instanceof BackupError ? e.message : 'The file could not be read.', 'error')
      return
    }
    const ok = await confirmDialog({
      title: 'Replace all data with this backup?',
      text: `Backup${parsed.exportedAt ? ` from ${new Date(parsed.exportedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}: ${countText(parsed.data)}.${parsed.dropped ? ` ${parsed.dropped} invalid record(s) will be skipped.` : ''} Your current data is saved as a safety copy first.`,
      confirm: 'Restore',
      danger: true,
    })
    if (!ok) return
    if (await restoreData(parsed.data, 'Before restoring a backup')) {
      toast('Backup restored')
      refreshSnaps()
    } else toast('Restore failed. Your data was not changed.', 'error')
  }

  const restoreSnap = async (s: Snapshot) => {
    const res = sanitizeData(s.data)
    if (!(await confirmDialog({ title: 'Restore this safety copy?', text: `${countText(res.data)}. Your current data is saved as a new safety copy first.`, confirm: 'Restore', danger: true }))) return
    if (await restoreData(res.data, 'Before restoring a safety copy')) {
      toast('Safety copy restored')
      refreshSnaps()
    }
  }

  const clearAll = async () => {
    const cur = getData()
    const total = COLLECTIONS.reduce((n, c) => n + cur[c].length, 0)
    if (!total) return toast('There is no data to clear.')
    if (!(await confirmDialog({ title: 'Delete ALL data?', text: `${countText(cur)} will be deleted. Export a backup first if you might need them.`, confirm: 'Continue', danger: true }))) return
    if (!(await confirmDialog({ title: 'Are you sure?', text: 'A safety copy is kept on this device until it is replaced by newer ones, but this is meant to be permanent.', confirm: 'Delete everything', danger: true }))) return
    if (await clearAllData()) {
      toast('All data deleted')
      refreshSnaps()
    }
  }

  return (
    <Page title="Reports & Data" back>
      <Section title="Measurement summary">
        <div className="mb-2 flex gap-2">
          <Select className="flex-1" value={sourceId} onChange={setSourceId} options={[{ value: '', label: 'All sources' }, ...d.sources.map((s) => ({ value: s.id, label: s.name }))]} />
        </div>
        <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
          {PERIODS.map((x) => (
            <Chip key={x.value} active={period === x.value} onClick={() => setPeriod(x.value)}>
              {x.label}
            </Chip>
          ))}
        </div>
        <Card>
          <div className="mb-2 text-sm text-muted">
            {periodCount} record{periodCount === 1 ? '' : 's'} · {srcName}
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="font-normal">Parameter</th>
                <th className="font-normal">Avg</th>
                <th className="font-normal">Min</th>
                <th className="font-normal">Max</th>
                <th className="text-right font-normal">n</th>
              </tr>
            </thead>
            <tbody>
              {summary.map(({ p, s }) => (
                <tr key={p} className="border-t border-line">
                  <td className="py-1.5">
                    {PARAM_INFO[p].short} <span className="text-xs text-muted">{paramUnit(p, settings.tempUnit)}</span>
                  </td>
                  <td className="font-semibold">{fmtNum(s.avg, PARAM_INFO[p].dec)}</td>
                  <td>{fmtNum(s.min, PARAM_INFO[p].dec)}</td>
                  <td>{fmtNum(s.max, PARAM_INFO[p].dec)}</td>
                  <td className="text-right text-muted">{s.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button
            size="sm"
            className="mt-3 w-full"
            icon={<Share2 size={16} />}
            onClick={async () => {
              const r = await shareText('Water quality summary', summaryText())
              if (r === 'copied') toast('Summary copied to clipboard')
              else if (r === 'failed') toast('Could not share the summary', 'error')
            }}
          >
            Share summary
          </Button>
        </Card>
      </Section>

      <Section title="Maintenance report">
        <Card>
          <div className="mb-3 grid grid-cols-4 gap-2 text-center">
            {(['overdue', 'due', 'upcoming', 'good'] as Status[]).map((s) => (
              <div key={s}>
                <div className="text-lg font-bold">{statusCounts[s]}</div>
                <StatusBadge status={s} />
              </div>
            ))}
          </div>
          <div className="border-t border-line pt-2 text-sm">
            <div className="mb-1 font-medium">Completed in the last 90 days: {done90.length}</div>
            {done90.slice(0, 5).map((r) => (
              <div key={r.id} className="flex justify-between gap-2 text-muted">
                <span className="truncate">
                  {maintKind(r.kind)} · {d.filters.find((f) => f.id === r.filterId)?.name}
                </span>
                <span className="shrink-0">{fmtDate(r.date)}</span>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section title="Export to CSV">
        <div className="grid gap-2">
          <Button icon={<FileSpreadsheet size={18} />} disabled={!ms.length} onClick={() => doExport(`water-measurements-${stampName()}.csv`, measurementsCSV(d, settings, sourceId), 'text/csv')}>
            Measurements{sourceId ? ` (${srcName})` : ''} · {ms.length}
          </Button>
          <Button icon={<FileSpreadsheet size={18} />} disabled={!d.maintenance.length} onClick={() => doExport(`water-maintenance-history-${stampName()}.csv`, maintenanceCSV(d), 'text/csv')}>
            Maintenance history · {d.maintenance.length}
          </Button>
          <Button icon={<FileSpreadsheet size={18} />} disabled={!d.filters.length} onClick={() => doExport(`water-components-${stampName()}.csv`, componentsCSV(d), 'text/csv')}>
            Components & schedules · {d.filters.length}
          </Button>
        </div>
      </Section>

      <Section title="Backup & restore">
        <Notice className="mb-3">Data is stored only on this device. Export a JSON backup regularly and keep it somewhere safe, for example in cloud storage or email.</Notice>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" icon={<Download size={18} />} onClick={() => doExport(`water-purification-backup-${stampName()}.json`, makeBackup(getData()), 'application/json')}>
            Back up (JSON)
          </Button>
          <Button icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>
            Restore
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="restore-input"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) onRestoreFile(f)
          }}
        />
      </Section>

      {snaps.length > 0 && (
        <Section title="Safety copies on this device">
          <p className="mb-2 text-xs text-muted">Saved automatically before a restore or a full clear. The 5 most recent are kept.</p>
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {snaps.map((s) => (
              <div key={s.id} className="flex items-center gap-2 px-4 py-2.5">
                <History size={18} className="shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{s.reason}</div>
                  <div className="text-xs text-muted">
                    {new Date(s.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · {s.counts.measurements} measurements
                  </div>
                </div>
                <Button size="sm" onClick={() => restoreSnap(s)}>
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Delete safety copy"
                  onClick={async () => {
                    if (await confirmDialog({ title: 'Delete this safety copy?', confirm: 'Delete', danger: true })) {
                      await deleteSnapshot(s.id).catch(() => {})
                      refreshSnaps()
                    }
                  }}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Danger zone">
        <Button variant="danger" className="w-full" icon={<DatabaseBackup size={18} />} onClick={clearAll}>
          Clear all data
        </Button>
      </Section>
    </Page>
  )
}

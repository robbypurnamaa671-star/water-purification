import { CheckCircle2, History, Info, Plus, Wrench } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { StatusBadge, statusTone } from '../components/bits'
import { Button, Chip, Empty, IconButton, Notice, Page, ProgressBar, Section, Segmented } from '../components/ui'
import { maintKind, tech } from '../lib/constants'
import { fmtDate, relDays, todayISO } from '../lib/date'
import { DUE_DAYS, STATUS_INFO, cycleProgress, daysLeft, filterStatus, fmtInterval, sortByUrgency, type Status } from '../lib/maintenance'
import { openComplete } from '../lib/sheets'
import { useData, useSettings } from '../lib/store'
import { cx } from '../lib/util'

const ORDER: Status[] = ['overdue', 'due', 'upcoming', 'good']

export default function Maintenance() {
  const d = useData()
  const { upcomingDays } = useSettings()
  const nav = useNavigate()
  const [q, setQ] = useSearchParams()
  const tab = q.get('tab') === 'history' ? 'history' : 'schedule'
  const filter = (q.get('status') as Status | null) ?? null
  const today = todayISO()
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(q)
    if (v) n.set(k, v)
    else n.delete(k)
    setQ(n, { replace: true })
  }
  const withStatus = useMemo(() => sortByUrgency(d.filters).map((f) => ({ f, st: filterStatus(f, upcomingDays, today) })), [d.filters, upcomingDays, today])
  const counts = Object.fromEntries(ORDER.map((s) => [s, withStatus.filter((x) => x.st === s).length])) as Record<Status, number>
  const shown = filter ? withStatus.filter((x) => x.st === filter) : withStatus
  const sysById = new Map(d.systems.map((s) => [s.id, s]))
  const history = useMemo(() => [...d.maintenance].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [d.maintenance])
  const fById = new Map(d.filters.map((f) => [f.id, f]))

  return (
    <Page
      title="Maintenance"
      subtitle={`${d.filters.length} tracked component${d.filters.length === 1 ? '' : 's'}`}
      actions={
        <IconButton label="Add component" onClick={() => nav('/maintenance/new')}>
          <Plus size={22} />
        </IconButton>
      }
    >
      {d.filters.length === 0 ? (
        <>
          <Empty
            icon={<Wrench size={30} />}
            title="Nothing to maintain yet"
            text="Add a filter, membrane, UV lamp or any other component, then set its replacement interval from the manufacturer's instructions."
            action={<Button variant="primary" onClick={() => nav('/maintenance/new')}>Add component</Button>}
          />
          <Notice className="mt-4" icon={<Info size={18} />}>
            There is no single interval that fits every filter. Use the manufacturer's guidance, then adjust for your water use and local water conditions.
          </Notice>
        </>
      ) : (
        <>
          <Segmented
            className="mb-4"
            value={tab}
            onChange={(v) => set('tab', v === 'schedule' ? '' : v)}
            options={[
              { value: 'schedule', label: 'Schedule' },
              { value: 'history', label: `History (${d.maintenance.length})` },
            ]}
          />
          {tab === 'schedule' ? (
            <>
              <div className="mb-3 grid grid-cols-4 gap-2" role="group" aria-label="Filter by status">
                {ORDER.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={filter === s}
                    onClick={() => set('status', filter === s ? '' : s)}
                    className={cx('rounded-2xl border bg-surface p-2.5 text-center transition active:scale-95', filter === s ? 'border-accent ring-1 ring-accent' : 'border-line')}
                  >
                    <div className="text-xl font-bold">{counts[s]}</div>
                    <div className="mt-0.5 flex justify-center">
                      <StatusBadge status={s} />
                    </div>
                  </button>
                ))}
              </div>
              <p className="mb-4 text-xs text-muted">
                Overdue: past the due date · Due: within {DUE_DAYS} days · Upcoming: within {upcomingDays} days (change in Settings) · Good: later.
              </p>
              {filter && (
                <div className="mb-3">
                  <Chip active onClick={() => set('status', '')}>
                    Showing {STATUS_INFO[filter].label} · clear
                  </Chip>
                </div>
              )}
              <div className="space-y-2.5">
                {shown.map(({ f, st }) => {
                  const left = daysLeft(f, today)
                  const sys = sysById.get(f.systemId)
                  return (
                    <div key={f.id} className="card-shadow rounded-2xl border border-line bg-surface">
                      <button type="button" onClick={() => nav(`/maintenance/${f.id}`)} className="block w-full px-4 pt-3.5 pb-3 text-left">
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{f.name}</span>
                            <span className="block truncate text-xs text-muted">
                              {tech(f.tech).label}
                              {sys && ` · ${sys.name}`}
                            </span>
                          </span>
                          <StatusBadge status={st} />
                        </div>
                        <ProgressBar className="mt-3" pct={cycleProgress(f, d.maintenance, today)} tone={statusTone(st) as 'good'} />
                        <div className="mt-1.5 flex justify-between text-xs text-muted">
                          <span>
                            Due {fmtDate(f.dueOn)} ({relDays(left)})
                          </span>
                          <span>{fmtInterval(f.intervalN, f.intervalUnit)}</span>
                        </div>
                      </button>
                      {st !== 'good' && (
                        <div className="border-t border-line px-2 py-1.5">
                          <Button size="sm" variant="ghost" className="w-full text-accent-strong dark:text-accent" icon={<CheckCircle2 size={16} />} onClick={() => openComplete(f.id)}>
                            Mark as completed
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
                {!shown.length && <p className="py-8 text-center text-sm text-muted">No components with this status.</p>}
              </div>
            </>
          ) : history.length ? (
            <Section>
              <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {history.map((r) => {
                  const f = fById.get(r.filterId)
                  return (
                    <button key={r.id} type="button" onClick={() => f && nav(`/maintenance/${f.id}`)} className="flex w-full gap-3 px-4 py-3 text-left active:bg-surface-2">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-good/12 text-good">
                        <CheckCircle2 size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {maintKind(r.kind)} · {f?.name}
                        </span>
                        <span className="block text-xs text-muted">
                          {fmtDate(r.date)}
                          {r.nextDueOn && ` · next due ${fmtDate(r.nextDueOn)}`}
                        </span>
                        {r.notes && <span className="mt-0.5 block truncate text-xs text-muted">{r.notes}</span>}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Section>
          ) : (
            <Empty icon={<History size={28} />} title="No maintenance recorded yet" text="When you mark a task as completed it is added here." />
          )}
        </>
      )}
    </Page>
  )
}

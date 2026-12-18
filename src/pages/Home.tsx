import { Calculator, ChevronRight, ClipboardPlus, Droplets, Filter, Lightbulb, MapPin, ShieldAlert, Wrench } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { MeasurementRow, ParamChip, SourceIcon, StatusBadge } from '../components/bits'
import { Sparkline } from '../components/charts'
import { Card, Empty, Section, Stat } from '../components/ui'
import { tipOfDay } from '../content/tips'
import { appearanceLabel, odorLabel } from '../lib/constants'
import { fmtDate, fmtDateTime, fmtLongToday, relDays, todayISO } from '../lib/date'
import { daysLeft, filterStatus, sortByUrgency } from '../lib/maintenance'
import { series, sortByTimeDesc, type Param } from '../lib/quality'
import { useData, useSettings } from '../lib/store'

export default function Home() {
  const d = useData()
  const s = useSettings()
  const nav = useNavigate()
  const today = todayISO()
  const srcById = useMemo(() => new Map(d.sources.map((x) => [x.id, x])), [d.sources])
  const recent = useMemo(() => sortByTimeDesc(d.measurements), [d.measurements])
  const latest = recent[0]
  const activeSystems = d.systems.filter((x) => x.active).length
  const upcoming = sortByUrgency(d.filters).filter((f) => filterStatus(f, s.upcomingDays, today) !== 'good')
  const attention = upcoming.filter((f) => ['due', 'overdue'].includes(filterStatus(f, s.upcomingDays, today))).length
  const nextFilters = sortByUrgency(d.filters).slice(0, 3)

  // Trend for the latest reading's source: TDS if recorded, else the first parameter with data.
  const latestSource = latest?.sourceId
  const trend = useMemo(() => {
    if (!latestSource) return null
    const ms = d.measurements.filter((m) => m.sourceId === latestSource)
    for (const p of ['tds', 'ph', 'turbidity', 'temperature'] as Param[]) {
      const pts = series(ms, p).slice(-12)
      if (pts.length >= 2) return { p, pts }
    }
    return null
  }, [d.measurements, latestSource])

  return (
    <div className="pb-28">
      <header className="hero pt-safe text-white">
        <div className="mx-auto max-w-3xl px-5 pt-6 pb-16">
          <p className="text-sm text-white/75">{fmtLongToday()}</p>
          <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Droplets size={26} /> Water Purification
          </h1>
          <p className="mt-1 text-sm text-white/80">
            {d.sources.length === 0 ? 'Add a water source to start logging.' : attention > 0 ? `${attention} maintenance task${attention > 1 ? 's' : ''} need${attention > 1 ? '' : 's'} attention.` : 'Your records at a glance.'}
          </p>
        </div>
      </header>
      <main className="mx-auto -mt-10 max-w-3xl px-4">
        <div className="mb-6 grid grid-cols-3 gap-2.5">
          <button type="button" className="text-left" onClick={() => nav('/sources')}>
            <Stat label="Sources" value={d.sources.length} sub="monitored" icon={<MapPin size={13} />} />
          </button>
          <button type="button" className="text-left" onClick={() => nav('/systems')}>
            <Stat label="Systems" value={activeSystems} sub="active" icon={<Filter size={13} />} />
          </button>
          <button type="button" className="text-left" onClick={() => nav('/maintenance')}>
            <Stat label="Maintenance" value={upcoming.length} sub={attention ? `${attention} due/overdue` : 'coming up'} icon={<Wrench size={13} />} />
          </button>
        </div>

        <Section title="Latest measurement" action={latest && <LinkBtn onClick={() => nav('/quality')}>History</LinkBtn>}>
          {latest ? (
            <Card onClick={() => nav(`/quality/r/${latest.id}`)}>
              <div className="flex items-center gap-3">
                <SourceIcon source={srcById.get(latest.sourceId)} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{srcById.get(latest.sourceId)?.name}</div>
                  <div className="text-xs text-muted">{fmtDateTime(latest.takenAt)}</div>
                </div>
                {trend && (
                  <div className="text-right">
                    <Sparkline points={trend.pts} />
                    <div className="text-[10px] text-muted">{trend.p === 'tds' ? 'TDS' : trend.p === 'ph' ? 'pH' : trend.p} trend</div>
                  </div>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(['ph', 'tds', 'turbidity', 'temperature'] as Param[]).map((p) => (
                  <ParamChip key={p} m={latest} p={p} />
                ))}
              </div>
              {(latest.appearance || latest.odor) && (
                <p className="mt-2 text-xs text-muted">{[appearanceLabel(latest.appearance), latest.odor ? odorLabel(latest.odor) : ''].filter(Boolean).join(' · ')}</p>
              )}
            </Card>
          ) : (
            <Empty
              icon={<ClipboardPlus size={28} />}
              title="No measurements yet"
              text="Record readings from your pH meter, TDS meter or turbidity kit to start tracking."
              action={<QuickBtn onClick={() => nav(d.sources.length ? '/quality/new' : '/sources/new')}>{d.sources.length ? 'Record a measurement' : 'Add a water source'}</QuickBtn>}
            />
          )}
        </Section>

        <Section title="Quick actions">
          <div className="grid grid-cols-2 gap-2.5">
            <QuickTile icon={<ClipboardPlus size={20} />} label="Record measurement" onClick={() => nav(d.sources.length ? '/quality/new' : '/sources/new')} />
            <QuickTile icon={<Filter size={20} />} label="Plan a system" onClick={() => nav('/systems/new')} />
            <QuickTile icon={<Wrench size={20} />} label="Add a filter" onClick={() => nav('/maintenance/new')} />
            <QuickTile icon={<Calculator size={20} />} label="Calculators" onClick={() => nav('/calculators')} />
          </div>
        </Section>

        <Section title="Upcoming maintenance" action={d.filters.length > 0 && <LinkBtn onClick={() => nav('/maintenance')}>All</LinkBtn>}>
          {nextFilters.length ? (
            <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {nextFilters.map((f) => (
                <button key={f.id} type="button" onClick={() => nav(`/maintenance/${f.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{f.name}</div>
                    <div className="text-xs text-muted">
                      Due {fmtDate(f.dueOn)} · {relDays(daysLeft(f, today))}
                    </div>
                  </div>
                  <StatusBadge status={filterStatus(f, s.upcomingDays, today)} />
                </button>
              ))}
            </div>
          ) : (
            <Empty icon={<Wrench size={28} />} title="No filters tracked" text="Add filters and components with your own replacement intervals to see what is coming up." />
          )}
        </Section>

        {recent.length > 1 && (
          <Section title="Recent history">
            <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {recent.slice(1, 4).map((m) => (
                <MeasurementRow key={m.id} m={m} source={srcById.get(m.sourceId)} />
              ))}
            </div>
          </Section>
        )}

        <Section title="Tip of the day">
          <div className="flex gap-3 rounded-2xl border border-aqua/25 bg-aqua-soft/60 p-4">
            <Lightbulb size={20} className="mt-0.5 shrink-0 text-aqua" />
            <p className="text-sm leading-relaxed">{tipOfDay()}</p>
          </div>
        </Section>

        <button type="button" onClick={() => nav('/safety')} className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 p-4 text-left text-sm">
          <ShieldAlert size={20} className="shrink-0 text-warn" />
          <span className="flex-1">Readings cannot prove water is safe to drink. Read the Water Safety Guide.</span>
          <ChevronRight size={18} className="text-muted" />
        </button>
      </main>
    </div>
  )
}

function LinkBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-8 items-center gap-0.5 text-sm font-medium text-accent-strong dark:text-accent">
      {children}
      <ChevronRight size={16} />
    </button>
  )
}

function QuickBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="h-11 rounded-xl bg-accent px-4 text-[15px] font-medium text-accent-ink active:scale-[0.97]">
      {children}
    </button>
  )
}

function QuickTile({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card-shadow flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 text-left text-sm font-medium active:scale-[0.98] active:bg-surface-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong dark:text-accent">{icon}</span>
      {label}
    </button>
  )
}

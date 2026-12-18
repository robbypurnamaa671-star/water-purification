import { ArrowDownRight, ArrowUpRight, ClipboardPlus, Info, Minus, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { MeasurementRow } from '../components/bits'
import { LineChart } from '../components/charts'
import { Button, Chip, Empty, IconButton, Notice, Page, Section, Segmented } from '../components/ui'
import { fmtDate, fmtShort } from '../lib/date'
import { paramUnit } from '../lib/format'
import { cToF, fmtNum } from '../lib/num'
import { PARAM_INFO, PARAMS, PERIODS, comparePeriods, inLastDays, series, sortByTimeDesc, stats, type Param, type PeriodDays, type Point } from '../lib/quality'
import { useData, useSettings } from '../lib/store'
import type { Measurement } from '../lib/types'

type Tab = 'records' | 'trends' | 'compare'

export default function Quality() {
  const d = useData()
  const nav = useNavigate()
  const [q, setQ] = useSearchParams()
  const tab = (q.get('tab') as Tab) || 'records'
  const sourceParam = q.get('source') ?? ''
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(q)
    if (v) n.set(k, v)
    else n.delete(k)
    setQ(n, { replace: true })
  }
  const srcById = useMemo(() => new Map(d.sources.map((x) => [x.id, x])), [d.sources])
  const sorted = useMemo(() => sortByTimeDesc(d.measurements), [d.measurements])
  // Trends and comparisons are per source: mixing sources in one line would mislead.
  const sourceId = sourceParam && srcById.has(sourceParam) ? sourceParam : tab === 'records' ? '' : (sorted[0]?.sourceId ?? d.sources[0]?.id ?? '')
  const filtered = sourceId ? sorted.filter((m) => m.sourceId === sourceId) : sorted

  return (
    <Page
      title="Water Quality"
      subtitle={`${d.measurements.length} record${d.measurements.length === 1 ? '' : 's'} · ${d.sources.length} source${d.sources.length === 1 ? '' : 's'}`}
      actions={
        d.sources.length > 0 && (
          <IconButton label="Record measurement" onClick={() => nav(`/quality/new${sourceId ? `?source=${sourceId}` : ''}`)}>
            <Plus size={22} />
          </IconButton>
        )
      }
    >
      {d.sources.length === 0 ? (
        <Empty
          icon={<ClipboardPlus size={30} />}
          title="Add a water source first"
          text="Measurements belong to a source, such as your kitchen tap, a well or a rain tank."
          action={<Button variant="primary" onClick={() => nav('/sources/new')}>Add water source</Button>}
        />
      ) : (
        <>
          <Segmented
            className="mb-3"
            value={tab}
            onChange={(v) => set('tab', v === 'records' ? '' : v)}
            options={[
              { value: 'records', label: 'Records' },
              { value: 'trends', label: 'Trends' },
              { value: 'compare', label: 'Compare' },
            ]}
          />
          <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter by water source">
            {tab === 'records' && (
              <Chip active={!sourceId} onClick={() => set('source', '')}>
                All sources
              </Chip>
            )}
            {d.sources.map((s) => (
              <Chip key={s.id} active={sourceId === s.id} onClick={() => set('source', s.id)}>
                {s.name}
              </Chip>
            ))}
          </div>
          {tab === 'records' && <Records list={filtered} srcById={srcById} showSource={!sourceId} onAdd={() => nav(`/quality/new${sourceId ? `?source=${sourceId}` : ''}`)} />}
          {tab === 'trends' && <Trends list={filtered} />}
          {tab === 'compare' && <Compare list={filtered} />}
        </>
      )}
    </Page>
  )
}

function Records({ list, srcById, showSource, onAdd }: { list: Measurement[]; srcById: Map<string, import('../lib/types').WaterSource>; showSource: boolean; onAdd: () => void }) {
  const groups = useMemo(() => {
    const g = new Map<string, Measurement[]>()
    for (const m of list) {
      const k = m.takenAt.slice(0, 7)
      g.set(k, [...(g.get(k) ?? []), m])
    }
    return [...g.entries()]
  }, [list])
  if (!list.length)
    return <Empty icon={<ClipboardPlus size={28} />} title="No records for this source" text="Readings you record will appear here, newest first." action={<Button variant="primary" onClick={onAdd}>Record measurement</Button>} />
  return (
    <>
      {groups.map(([month, ms]) => (
        <Section key={month} title={new Date(+month.slice(0, 4), +month.slice(5) - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}>
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {ms.map((m) => (
              <MeasurementRow key={m.id} m={m} source={srcById.get(m.sourceId)} showSource={showSource} />
            ))}
          </div>
        </Section>
      ))}
    </>
  )
}

function useSeries(list: Measurement[], p: Param): Point[] {
  const { tempUnit } = useSettings()
  return useMemo(() => {
    const pts = series(list, p)
    return p === 'temperature' && tempUnit === 'F' ? pts.map((x) => ({ ...x, v: cToF(x.v) })) : pts
  }, [list, p, tempUnit])
}

function Trends({ list }: { list: Measurement[] }) {
  const [q, setQ] = useSearchParams()
  const { tempUnit } = useSettings()
  const p = (q.get('param') as Param) || 'tds'
  const period = Number(q.get('period') ?? 90) as PeriodDays
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(q)
    n.set(k, v)
    setQ(n, { replace: true })
  }
  const all = useSeries(list, p)
  const pts = inLastDays(all, period)
  const st = stats(pts)
  const info = PARAM_INFO[p]
  const unit = paramUnit(p, tempUnit)
  return (
    <>
      <Segmented className="mb-3" value={p} onChange={(v) => set('param', v)} options={PARAMS.map((x) => ({ value: x, label: PARAM_INFO[x].short }))} />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        {PERIODS.map((x) => (
          <Chip key={x.value} active={period === x.value} onClick={() => set('period', String(x.value))}>
            {x.label}
          </Chip>
        ))}
      </div>
      <div className="card-shadow mb-4 rounded-2xl border border-line bg-surface p-3">
        <div className="mb-1 px-1 text-sm font-semibold">
          {info.label}
          {unit && <span className="font-normal text-muted"> ({unit})</span>}
        </div>
        {pts.length ? (
          <>
            <LineChart points={pts} band={p === 'temperature' ? null : info.band} unit={unit} dec={info.dec} label={info.label} />
            {info.band && p !== 'temperature' && (
              <p className="mt-1 flex items-center gap-1.5 px-1 text-xs text-muted">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: 'var(--chart-band)', opacity: 0.35 }} /> Shaded: reference {info.band.label} (not a safety limit)
              </p>
            )}
          </>
        ) : (
          <p className="px-1 py-10 text-center text-sm text-muted">No {info.label} readings in this period.</p>
        )}
      </div>
      {pts.length > 0 && (
        <div className="mb-4 grid grid-cols-4 gap-2 text-center">
          {[
            ['Readings', fmtNum(st.count, 0)],
            ['Average', fmtNum(st.avg, info.dec)],
            ['Lowest', fmtNum(st.min, info.dec)],
            ['Highest', fmtNum(st.max, info.dec)],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl border border-line bg-surface p-2">
              <div className="text-[11px] text-muted">{l}</div>
              <div className="truncate font-semibold">{v}</div>
            </div>
          ))}
        </div>
      )}
      <Notice icon={<Info size={18} />}>{info.refText}</Notice>
    </>
  )
}

function Compare({ list }: { list: Measurement[] }) {
  const [q, setQ] = useSearchParams()
  const days = (Number(q.get('cmp')) || 30) as 7 | 30 | 90 | 365
  const { tempUnit } = useSettings()
  const res = {
    ph: comparePeriods(useSeries(list, 'ph'), days),
    tds: comparePeriods(useSeries(list, 'tds'), days),
    turbidity: comparePeriods(useSeries(list, 'turbidity'), days),
    temperature: comparePeriods(useSeries(list, 'temperature'), days),
  }
  const r0 = res.ph
  return (
    <>
      <Segmented
        className="mb-3"
        value={String(days)}
        onChange={(v) => {
          const n = new URLSearchParams(q)
          n.set('cmp', v)
          setQ(n, { replace: true })
        }}
        options={[
          { value: '7', label: '7 days' },
          { value: '30', label: '30 days' },
          { value: '90', label: '90 days' },
          { value: '365', label: '1 year' },
        ]}
      />
      <p className="mb-3 text-xs text-muted">
        <b className="text-ink">This period</b> {fmtShort(r0.currentRange[0])} – {fmtDate(r0.currentRange[1])} compared with <b className="text-ink">previous</b>{' '}
        {fmtShort(r0.previousRange[0])} – {fmtDate(r0.previousRange[1])}. Averages of the readings in each period.
      </p>
      <div className="space-y-3">
        {PARAMS.map((p) => {
          const r = res[p]
          const info = PARAM_INFO[p]
          const unit = paramUnit(p, tempUnit)
          const ch = r.avgChange
          return (
            <div key={p} className="card-shadow rounded-2xl border border-line bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold">
                  {info.label} {unit && <span className="font-normal text-muted">({unit})</span>}
                </span>
                {ch !== null ? (
                  <span className="flex items-center gap-1 text-sm font-medium">
                    {Math.abs(ch) < 10 ** -info.dec ? <Minus size={16} /> : ch > 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                    {ch > 0 ? '+' : ''}
                    {fmtNum(ch, info.dec)}
                  </span>
                ) : (
                  <span className="text-xs text-muted">Not enough data</span>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="font-normal" />
                    <th className="font-normal">Avg</th>
                    <th className="font-normal">Min</th>
                    <th className="font-normal">Max</th>
                    <th className="text-right font-normal">n</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['This period', r.current],
                      ['Previous', r.previous],
                    ] as const
                  ).map(([l, s]) => (
                    <tr key={l}>
                      <td className="py-0.5 pr-2 text-muted">{l}</td>
                      <td className="font-semibold">{fmtNum(s.avg, info.dec)}</td>
                      <td>{fmtNum(s.min, info.dec)}</td>
                      <td>{fmtNum(s.max, info.dec)}</td>
                      <td className="text-right text-muted">{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
    </>
  )
}

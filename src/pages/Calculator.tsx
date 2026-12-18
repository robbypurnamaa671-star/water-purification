import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button, Card, Chip, FieldError, IconButton, Input, Label, Notice, NumberInput, Page, ProgressBar, Section, Segmented, Select } from '../components/ui'
import { DAYS_PER_MONTH, RATE_UNITS, filtrationCapacity, roProduction, storageNeed, usedSince, waterUsage, type RateUnit, type UsageItem } from '../lib/calc'
import { addDays, daysBetween, fmtDate, relDays, todayISO } from '../lib/date'
import { fmtInterval, nextDue } from '../lib/maintenance'
import { L_PER_US_GALLON, fmtNum, parseNum } from '../lib/num'
import { saveFilter, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { IntervalUnit } from '../lib/types'
import { uid } from '../lib/util'
import { CALCS } from './Calculators'

// ---------- shared ----------

/** Parse a numeric field: returns the value, or an error message. */
function num(raw: string, o: { min?: number; max?: number; required?: boolean; int?: boolean; gt0?: boolean } = {}): { v: number | null; e?: string } {
  const v = parseNum(raw)
  if (v === null) return o.required === false ? { v: null } : { v: null, e: 'Required' }
  if (Number.isNaN(v)) return { v: null, e: 'Enter a number' }
  if (o.int && !Number.isInteger(v)) return { v: null, e: 'Whole number' }
  if (o.gt0 && v <= 0) return { v: null, e: 'Must be more than 0' }
  if (o.min !== undefined && v < o.min) return { v: null, e: `Min ${fmtNum(o.min)}` }
  if (o.max !== undefined && v > o.max) return { v: null, e: `Max ${fmtNum(o.max)}` }
  return { v }
}

function NumField({ label, value, onChange, unit, hint, error, show, decimal = true }: { label: string; value: string; onChange: (v: string) => void; unit?: string; hint?: string; error?: string; show: boolean; decimal?: boolean }) {
  return (
    <Label label={label} hint={hint}>
      <NumberInput value={value} onChange={onChange} unit={unit} invalid={show && !!error} decimal={decimal} ariaLabel={label} />
      <FieldError msg={show ? error : undefined} />
    </Label>
  )
}

function Result({ label, value, sub, big }: { label: string; value: ReactNode; sub?: ReactNode; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-right">
        <span className={big ? 'text-2xl font-bold tracking-tight' : 'text-[15px] font-semibold'}>{value}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
    </div>
  )
}

function Results({ children, empty }: { children: ReactNode; empty?: boolean }) {
  return (
    <Section title="Estimate">
      <div className="card-shadow rounded-2xl border border-accent/25 bg-surface px-4 py-2" aria-live="polite">
        {empty ? <p className="py-4 text-center text-sm text-muted">Fill in the fields above to see the result.</p> : <div className="divide-y divide-line">{children}</div>}
      </div>
    </Section>
  )
}

function HowTo({ formula, assumptions }: { formula: ReactNode[]; assumptions: string[] }) {
  return (
    <Section title="How this is calculated">
      <Card>
        <ul className="mb-3 space-y-1 font-mono text-[13px]">
          {formula.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Assumptions</div>
        <ul className="prose-water text-sm text-muted">
          {assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Card>
    </Section>
  )
}

const L = (v: number, dec = 1) => `${fmtNum(v, dec)} L`
const days = (v: number) => (Number.isFinite(v) ? `${fmtNum(v, 1)} days` : '—')

// ---------- 1. usage ----------

const DEFAULT_ITEMS = (): UsageItem[] => [
  { id: uid(), name: 'Drinking', amount: 250, unit: 'mL', timesPerDay: 8 },
  { id: uid(), name: 'Cooking', amount: 1, unit: 'L', timesPerDay: 1 },
]

function Usage() {
  const [items, setItems] = useState<{ id: string; name: string; amount: string; unit: 'L' | 'mL'; times: string }[]>(() =>
    DEFAULT_ITEMS().map((i) => ({ id: i.id, name: i.name, amount: String(i.amount), unit: i.unit, times: String(i.timesPerDay) })),
  )
  const [people, setPeople] = useState('1')
  const p = num(people, { int: true, min: 1, max: 1000 })
  const parsed = items.map((i) => ({ i, a: num(i.amount, { min: 0, max: 100000 }), t: num(i.times, { min: 0, max: 1000 }) }))
  const ok = p.v !== null && parsed.every((x) => x.a.v !== null && x.t.v !== null) && items.length > 0
  const res = ok ? waterUsage(parsed.map((x) => ({ id: x.i.id, name: x.i.name, amount: x.a.v, unit: x.i.unit, timesPerDay: x.t.v })), p.v!) : null
  const upd = (id: string, patch: Partial<(typeof items)[number]>) => setItems((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  return (
    <>
      <Section title="Uses per person per day">
        <div className="space-y-2.5">
          {parsed.map(({ i, a, t }) => (
            <div key={i.id} className="card-shadow rounded-2xl border border-line bg-surface p-3">
              <div className="mb-2 flex gap-2">
                <Input value={i.name} maxLength={40} onChange={(e) => upd(i.id, { name: e.target.value })} aria-label="Use" placeholder="Use, e.g. Drinking" />
                <IconButton label={`Remove ${i.name || 'use'}`} onClick={() => setItems((s) => s.filter((x) => x.id !== i.id))}>
                  <Trash2 size={18} />
                </IconButton>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
                <div>
                  <NumberInput value={i.amount} onChange={(v) => upd(i.id, { amount: v })} invalid={!!a.e} ariaLabel="Amount" placeholder="Amount" />
                  <FieldError msg={a.e} />
                </div>
                <Segmented className="h-11" value={i.unit} onChange={(v) => upd(i.id, { unit: v })} options={[{ value: 'mL', label: 'mL' }, { value: 'L', label: 'L' }]} />
                <div>
                  <NumberInput value={i.times} onChange={(v) => upd(i.id, { times: v })} unit="× / day" invalid={!!t.e} ariaLabel="Times per day" />
                  <FieldError msg={t.e} />
                </div>
              </div>
              {res && (
                <div className="mt-1.5 text-right text-xs text-muted">
                  = {L(res.rows.find((r) => r.id === i.id)!.perPerson, 2)} per person per day
                </div>
              )}
            </div>
          ))}
        </div>
        <Button className="mt-3 w-full" icon={<Plus size={18} />} onClick={() => setItems((s) => [...s, { id: uid(), name: '', amount: '', unit: 'L', times: '1' }])} disabled={items.length >= 20}>
          Add a use
        </Button>
      </Section>
      <NumField label="Number of people" value={people} onChange={setPeople} error={p.e} show decimal={false} />
      <Results empty={!res}>
        {res && (
          <>
            <Result label="Per day" value={L(res.daily)} big sub={`${fmtNum(res.daily * 1000, 0)} mL`} />
            <Result label="Per week" value={L(res.weekly)} />
            <Result label={`Per month (${DAYS_PER_MONTH} days)`} value={L(res.monthly)} />
            <Result label="Per year" value={L(res.yearly, 0)} />
          </>
        )}
      </Results>
      <HowTo
        formula={['use per day = amount (L) × times per day', 'daily = Σ uses × people', 'weekly = daily × 7', `monthly = daily × ${DAYS_PER_MONTH}`, 'yearly = daily × 365']}
        assumptions={['1 L = 1,000 mL.', `A month is counted as ${DAYS_PER_MONTH} days.`, 'Every person uses the same amounts; adjust the uses if that is not the case.', 'Only the uses you list are counted.']}
      />
    </>
  )
}

// ---------- 2. capacity ----------

function Capacity() {
  const today = todayISO()
  const [rated, setRated] = useState('')
  const [daily, setDaily] = useState('')
  const [mode, setMode] = useState<'used' | 'date'>('date')
  const [used, setUsed] = useState('0')
  const [installed, setInstalled] = useState(today)
  const r = num(rated, { gt0: true, max: 10_000_000 })
  const dly = num(daily, { gt0: true, max: 1_000_000 })
  const u = num(used, { min: 0, max: 10_000_000 })
  const dateErr = mode === 'date' && (!installed ? 'Required' : installed > today ? 'Cannot be in the future' : undefined)
  const usedL = mode === 'used' ? u.v : !dateErr && dly.v !== null ? usedSince(installed, dly.v, today) : null
  const res = r.v !== null && dly.v !== null && usedL !== null ? filtrationCapacity({ ratedL: r.v, usedL, dailyL: dly.v, today }) : null
  const show = rated !== '' || daily !== ''
  return (
    <>
      <NumField label="Rated capacity" value={rated} onChange={setRated} unit="L" hint="From the manufacturer, e.g. 3,800 L (about 1,000 US gallons)." error={r.e} show={show} />
      <NumField label="Average daily use through this filter" value={daily} onChange={setDaily} unit="L/day" error={dly.e} show={show} />
      <Label label="Water already filtered" group>
        <Segmented
          className="mb-2"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'date', label: 'From install date' },
            { value: 'used', label: 'I know the litres' },
          ]}
        />
        {mode === 'date' ? (
          <>
            <Input type="date" value={installed} max={today} onChange={(e) => setInstalled(e.target.value)} aria-label="Installation date" />
            <FieldError msg={dateErr || undefined} />
          </>
        ) : (
          <>
            <NumberInput value={used} onChange={setUsed} unit="L" invalid={!!u.e} ariaLabel="Litres used" />
            <FieldError msg={u.e} />
          </>
        )}
      </Label>
      <Results empty={!res}>
        {res && (
          <>
            <div className="py-3">
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted">Capacity used</span>
                <span className="font-semibold">{fmtNum(res.usedPct, 1)}%</span>
              </div>
              <ProgressBar pct={res.usedPct} tone={res.usedPct >= 100 ? 'danger' : res.usedPct >= 85 ? 'warn' : 'accent'} />
            </div>
            <Result label="Remaining capacity" value={L(res.remaining, 0)} big sub={`${fmtNum(res.remaining / L_PER_US_GALLON, 0)} US gal`} />
            <Result label="Estimated days remaining" value={days(res.daysRemaining)} />
            <Result label="Capacity reached around" value={res.remaining > 0 ? fmtDate(res.endDate) : 'Already reached'} />
            <Result label="Total life at this usage" value={days(res.totalDays)} />
          </>
        )}
      </Results>
      {res && res.remaining === 0 && <Notice tone="warn" className="mb-4">The rated capacity has been reached. Replace the filter as the manufacturer instructs.</Notice>}
      <HowTo
        formula={[
          'used = litres entered, or daily use × days since installation',
          'remaining = max(0, rated − used)',
          'days remaining = remaining ÷ daily use',
          'total life = rated ÷ daily use',
        ]}
        assumptions={[
          'Daily use stays constant.',
          'Rated capacity is the manufacturer figure under test conditions; dirty water, high flow or sediment can shorten real life.',
          'Many filters also have a time limit (for example 6 months). Replace at whichever comes first.',
        ]}
      />
    </>
  )
}

// ---------- 3. RO ----------

function RO() {
  const [rate, setRate] = useState('75')
  const [unit, setUnit] = useState<RateUnit>('gpd')
  const [hours, setHours] = useState('4')
  const [rec, setRec] = useState('25')
  const [perf, setPerf] = useState('100')
  const r = num(rate, { gt0: true, max: 1_000_000 })
  const h = num(hours, { gt0: true, max: 24 })
  const rc = num(rec, { gt0: true, max: 99 })
  const pf = num(perf, { gt0: true, max: 100 })
  const res = r.v !== null && h.v !== null && rc.v !== null && pf.v !== null ? roProduction({ rate: r.v, unit, hours: h.v, recoveryPct: rc.v, performancePct: pf.v }) : null
  return (
    <>
      <Label label="System output rating" group>
        <div className="flex gap-2">
          <div className="flex-1">
            <NumberInput value={rate} onChange={setRate} invalid={!!r.e} ariaLabel="Output rating" />
          </div>
          <Select className="w-44" value={unit} onChange={setUnit} options={RATE_UNITS} />
        </div>
        <FieldError msg={r.e} />
      </Label>
      <NumField label="Operating time per day" value={hours} onChange={setHours} unit="hours" hint="How long the system actually produces water each day (0–24)." error={h.e} show />
      <NumField label="Recovery ratio" value={rec} onChange={setRec} unit="%" hint="Share of feed water that becomes purified water. Use your system's specification." error={rc.e} show />
      <NumField label="Actual performance vs rating (optional)" value={perf} onChange={setPerf} unit="%" hint="Lower this if your water is cold or pressure is low. 100% = rated output." error={pf.e} show />
      <Results empty={!res}>
        {res && (
          <>
            <Result label="Purified water per day" value={L(res.product)} big sub={`${fmtNum(res.product / L_PER_US_GALLON, 1)} US gal · ${L(res.perHour, 2)}/hour`} />
            <Result label="Wastewater (concentrate) per day" value={L(res.waste)} sub={`${fmtNum(res.wastePerLitre, 2)} L per litre purified`} />
            <Result label="Total feed water per day" value={L(res.feed)} />
            <Result label="Purified per week" value={L(res.weekly)} />
            <Result label={`Purified per month (${DAYS_PER_MONTH} d)`} value={L(res.monthly, 0)} />
          </>
        )}
      </Results>
      <HowTo
        formula={[
          'rate (L/h) = GPD × 3.785 ÷ 24, or L/day ÷ 24',
          'purified = rate × hours × performance %',
          'feed = purified ÷ recovery',
          'wastewater = feed − purified',
        ]}
        assumptions={[
          '1 US gallon = 3.785 L.',
          'Ratings (GPD) are measured at standard test pressure and temperature. Real output is often lower, especially in cold water or at low pressure.',
          'The recovery ratio is the one you enter; it is not estimated by the app.',
          'Tank-based systems stop producing when the tank is full, so operating time may be shorter than you think.',
        ]}
      />
    </>
  )
}

// ---------- 4. storage ----------

function Storage() {
  const [daily, setDaily] = useState('')
  const [dys, setDays] = useState('3')
  const [margin, setMargin] = useState('10')
  const [container, setContainer] = useState('')
  const d = num(daily, { gt0: true, max: 1_000_000 })
  const n = num(dys, { gt0: true, max: 3650 })
  const m = num(margin, { min: 0, max: 200 })
  const c = num(container, { gt0: true, max: 1_000_000, required: false })
  const res = d.v !== null && n.v !== null && m.v !== null && !c.e ? storageNeed({ dailyL: d.v, days: n.v, marginPct: m.v, containerL: c.v }) : null
  return (
    <>
      <NumField label="Daily water consumption" value={daily} onChange={setDaily} unit="L/day" hint="Total for everyone. Use the Water Usage calculator if unsure." error={d.e} show={daily !== ''} />
      <NumField label="Days of supply" value={dys} onChange={setDays} unit="days" error={n.e} show />
      <NumField label="Safety margin" value={margin} onChange={setMargin} unit="%" hint="Extra for spills, hot weather or guests." error={m.e} show />
      <NumField label="Container size (optional)" value={container} onChange={setContainer} unit="L" error={c.e} show />
      <Results empty={!res}>
        {res && (
          <>
            <Result label="Storage needed" value={L(res.required, 0)} big sub={`${fmtNum(res.gallons, 1)} US gal · ${fmtNum(res.m3, 2)} m³`} />
            <Result label="Without margin" value={L(res.base, 0)} />
            {res.containers !== null && <Result label={`Containers of ${fmtNum(c.v, 1)} L`} value={fmtNum(res.containers, 0)} sub="rounded up" />}
          </>
        )}
      </Results>
      <HowTo
        formula={['base = daily use × days', 'required = base × (1 + margin %)', 'containers = ⌈required ÷ container size⌉']}
        assumptions={['Consumption is the same every day.', 'Public health agencies often suggest planning at least a few days of emergency drinking water per person. Check your local guidance.', 'Rotate stored water and keep containers clean and covered.']}
      />
    </>
  )
}

// ---------- 5. replacement ----------

function Replacement() {
  const today = todayISO()
  const d = useData()
  const nav = useNavigate()
  const [start, setStart] = useState(today)
  const [n, setN] = useState('6')
  const [unit, setUnit] = useState<IntervalUnit>('months')
  const [target, setTarget] = useState('')
  const v = num(n, { int: true, gt0: true, max: unit === 'days' ? 3650 : unit === 'weeks' ? 520 : 120 })
  const due = start && v.v !== null ? nextDue(start, v.v, unit) : ''
  const left = due ? daysBetween(today, due) : 0
  const apply = async () => {
    const f = d.filters.find((x) => x.id === target)
    if (!f || !due || v.v === null) return
    if (await saveFilter({ ...f, installedOn: start <= today ? start : f.installedOn, intervalN: v.v, intervalUnit: unit, dueOn: due })) {
      toast(`${f.name}: due ${fmtDate(due)}`)
      nav(`/maintenance/${f.id}`)
    }
  }
  return (
    <>
      <Label label="Installed or last replaced">
        <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </Label>
      <Label label="Replacement interval" group hint="Use the manufacturer's recommendation, then adjust for your water use and conditions.">
        <div className="flex gap-2">
          <div className="w-28 shrink-0">
            <NumberInput value={n} onChange={setN} decimal={false} invalid={!!v.e} ariaLabel="Interval" />
          </div>
          {(['days', 'weeks', 'months'] as IntervalUnit[]).map((u) => (
            <Chip key={u} active={unit === u} onClick={() => setUnit(u)} className="flex-1 justify-center">
              {u}
            </Chip>
          ))}
        </div>
        <FieldError msg={v.e} />
      </Label>
      <div className="mb-4 flex flex-wrap gap-2">
        <span className="self-center text-xs text-muted">Adjust:</span>
        {[-1, 1].map((dlt) => (
          <Chip key={dlt} onClick={() => v.v !== null && setN(String(Math.max(1, v.v + dlt)))}>
            {dlt > 0 ? '+' : '−'}1 {unit.replace(/s$/, '')}
          </Chip>
        ))}
      </div>
      <Results empty={!due}>
        {due && (
          <>
            <Result label="Estimated replacement date" value={fmtDate(due)} big sub={relDays(left)} />
            <Result label="Interval" value={fmtInterval(v.v!, unit)} sub={`${daysBetween(start, due)} days`} />
            <Result label="Then the following one" value={fmtDate(nextDue(due, v.v!, unit))} />
          </>
        )}
      </Results>
      {due && d.filters.length > 0 && (
        <Section title="Apply to a tracked component">
          <div className="flex gap-2">
            <Select className="flex-1" value={target} onChange={setTarget} options={[{ value: '', label: 'Choose component…' }, ...d.filters.map((f) => ({ value: f.id, label: f.name }))]} />
            <Button variant="primary" disabled={!target} onClick={apply}>
              Apply
            </Button>
          </div>
        </Section>
      )}
      <HowTo
        formula={['days/weeks: date + n × 1 or 7 days', 'months: same day n calendar months later (31 Jan + 1 month = 28/29 Feb)']}
        assumptions={['No single interval suits every filter. Follow the manufacturer, and shorten it for dirty water, heavy use or a drop in performance.', `Today is ${fmtDate(today)}; a date in the past is shown as overdue (e.g. ${relDays(daysBetween(today, addDays(today, -3)))}).`]}
      />
    </>
  )
}

const VIEWS: Record<string, () => ReactNode> = { usage: Usage, capacity: Capacity, ro: RO, storage: Storage, replacement: Replacement }

export default function Calculator() {
  const { id } = useParams()
  const meta = CALCS.find((c) => c.id === id)
  const View = id ? VIEWS[id] : undefined
  if (!meta || !View) return <Page title="Not found" back>This calculator does not exist.</Page>
  return (
    <Page title={meta.title} subtitle={meta.sub} back>
      <View />
    </Page>
  )
}

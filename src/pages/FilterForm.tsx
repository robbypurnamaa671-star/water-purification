import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, Chip, FieldError, Input, Label, Notice, NumberInput, Page, Select, TextArea } from '../components/ui'
import { TECHS, TEXT_MAX, tech } from '../lib/constants'
import { fmtDate, todayISO } from '../lib/date'
import { nextDue } from '../lib/maintenance'
import { saveFilter, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { IntervalUnit, TechId } from '../lib/types'
import { uid } from '../lib/util'
import { MAX_INTERVAL } from '../lib/validate'

const BASES = ['Manufacturer instructions', 'Actual water usage', 'Local water conditions', 'Installer advice']

export default function FilterForm() {
  const { id } = useParams()
  const [q] = useSearchParams()
  const d = useData()
  const nav = useNavigate()
  const existing = id ? d.filters.find((f) => f.id === id) : undefined
  const qSystem = d.systems.find((s) => s.id === q.get('system'))
  const qStage = qSystem?.stages.find((s) => s.id === q.get('stage'))
  const [newId] = useState(uid)
  const [name, setName] = useState(existing?.name ?? (qStage ? qStage.label || tech(qStage.tech).label : ''))
  const [techId, setTech] = useState<TechId>(existing?.tech ?? qStage?.tech ?? 'sediment')
  const [systemId, setSystemId] = useState(existing?.systemId ?? qSystem?.id ?? '')
  const [stageId, setStageId] = useState(existing?.stageId ?? qStage?.id ?? '')
  const [installedOn, setInstalledOn] = useState(existing?.installedOn ?? todayISO())
  const [n, setN] = useState(String(existing?.intervalN ?? ''))
  const [unit, setUnit] = useState<IntervalUnit>(existing?.intervalUnit ?? 'months')
  // null = follow the calculated date; a string = the user's own date.
  const [dueManual, setDueManual] = useState<string | null>(existing?.dueOn ?? null)
  const [basis, setBasis] = useState(existing?.basis ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [err, setErr] = useState<Record<string, string>>({})

  const nNum = Number(n)
  const nValid = Number.isInteger(nNum) && nNum >= 1 && nNum <= MAX_INTERVAL[unit]
  const computed = nValid && installedOn ? nextDue(installedOn, nNum, unit) : ''
  const dueOn = dueManual ?? computed

  if (id && !existing) return <Page title="Not found" back>This component no longer exists.</Page>
  const sys = d.systems.find((s) => s.id === systemId)
  // A stage can be tracked by only one component.
  const takenStages = new Set(d.filters.filter((f) => f.id !== existing?.id && f.systemId === systemId && f.stageId).map((f) => f.stageId))

  const save = async () => {
    const e: Record<string, string> = {}
    const nm = name.trim()
    if (!nm) e.name = 'Give the component a name.'
    if (!installedOn) e.installedOn = 'Enter the installation or last replacement date.'
    else if (installedOn > todayISO()) e.installedOn = 'The date cannot be in the future.'
    if (!nValid) e.interval = `Enter a whole number from 1 to ${MAX_INTERVAL[unit]}.`
    if (!dueOn) e.dueOn = 'Enter the expected replacement date.'
    else if (installedOn && dueOn <= installedOn) e.dueOn = 'The due date must be after the installation date.'
    setErr(e)
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('[role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50)
      return
    }
    const rec = {
      id: existing?.id ?? newId,
      name: nm,
      tech: techId,
      systemId,
      stageId: sys && sys.stages.some((s) => s.id === stageId) ? stageId : '',
      installedOn,
      intervalN: nNum,
      intervalUnit: unit,
      dueOn,
      basis: basis.trim(),
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? '',
      updatedAt: '',
    }
    if (await saveFilter(rec)) {
      toast(existing ? 'Component updated' : 'Component added')
      nav(`/maintenance/${rec.id}`, { replace: true })
    }
  }

  return (
    <Page title={existing ? 'Edit component' : 'Add component'} back>
      <Label label="Name">
        <Input value={name} maxLength={TEXT_MAX.name} placeholder="e.g. Sediment cartridge, UV lamp" onChange={(e) => setName(e.target.value)} />
        <FieldError msg={err.name} />
      </Label>
      <Label label="Type">
        <Select value={techId} onChange={setTech} options={TECHS.map((t) => ({ value: t.value, label: t.label }))} />
      </Label>
      <div className="grid grid-cols-2 gap-3">
        <Label label="System">
          <Select
            value={systemId}
            onChange={(v) => {
              setSystemId(v)
              setStageId('')
            }}
            options={[{ value: '', label: 'Standalone' }, ...d.systems.map((s) => ({ value: s.id, label: s.name }))]}
          />
        </Label>
        <Label label="Stage">
          <Select
            value={stageId}
            onChange={(v) => {
              setStageId(v)
              const st = sys?.stages.find((x) => x.id === v)
              if (st) {
                setTech(st.tech)
                if (!name.trim()) setName(st.label || tech(st.tech).label)
              }
            }}
            options={[
              { value: '', label: sys ? 'Not linked' : '—' },
              ...(sys?.stages ?? []).filter((s) => !takenStages.has(s.id)).map((s) => ({ value: s.id, label: `${sys!.stages.indexOf(s) + 1}. ${s.label || tech(s.tech).label}` })),
            ]}
          />
        </Label>
      </div>
      <Label label="Installed or last replaced">
        <Input type="date" value={installedOn} max={todayISO()} onChange={(e) => setInstalledOn(e.target.value)} />
        <FieldError msg={err.installedOn} />
      </Label>
      <Label label="Maintenance interval" group hint="Use the manufacturer's recommendation, then adjust for your actual water use and local water conditions.">
        <div className="flex gap-2">
          <div className="w-28 shrink-0">
            <NumberInput value={n} onChange={setN} decimal={false} placeholder="e.g. 6" invalid={!!err.interval} ariaLabel="Interval" />
          </div>
          <div className="flex flex-1 gap-1.5">
            {(['days', 'weeks', 'months'] as IntervalUnit[]).map((u) => (
              <Chip key={u} active={unit === u} onClick={() => setUnit(u)} className="flex-1 justify-center">
                {u}
              </Chip>
            ))}
          </div>
        </div>
        <FieldError msg={err.interval} />
      </Label>
      <Label label="Expected replacement date" hint={computed ? `Calculated: ${fmtDate(computed)}. You can set a different date.` : 'Set the interval to calculate it, or pick a date.'}>
        <div className="flex gap-2">
          <Input
            type="date"
            value={dueOn}
            min={installedOn}
            onChange={(e) => setDueManual(e.target.value)}
          />
          {dueManual !== null && computed && dueOn !== computed && (
            <Button size="md" onClick={() => setDueManual(null)}>
              Reset
            </Button>
          )}
        </div>
        <FieldError msg={err.dueOn} />
      </Label>
      <Label label="Interval based on" group>
        <div className="mb-2 flex flex-wrap gap-2">
          {BASES.map((b) => (
            <Chip key={b} active={basis === b} onClick={() => setBasis(basis === b ? '' : b)}>
              {b}
            </Chip>
          ))}
        </div>
        <Input value={basis} maxLength={TEXT_MAX.short} placeholder="Or describe, e.g. 6 months or 3,800 L, whichever first" onChange={(e) => setBasis(e.target.value)} aria-label="Interval based on" />
      </Label>
      <Label label="Notes">
        <TextArea value={notes} maxLength={2000} placeholder="Brand, part number, where to buy…" onChange={(e) => setNotes(e.target.value)} />
      </Label>
      <Notice className="mb-2">Dirty water, high use or a drop in flow or taste can mean a component needs service sooner than scheduled.</Notice>
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={() => nav(-1)}>
          Cancel
        </Button>
        <Button variant="primary" className="flex-1" onClick={save}>
          {existing ? 'Save changes' : 'Add component'}
        </Button>
      </div>
    </Page>
  )
}

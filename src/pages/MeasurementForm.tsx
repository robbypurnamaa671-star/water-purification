import { Info } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, FieldError, Input, Label, Notice, NumberInput, Page, Select, TextArea } from '../components/ui'
import { APPEARANCES, ODORS } from '../lib/constants'
import { nowLocal } from '../lib/date'
import { tempUnitLabel } from '../lib/format'
import { cToF, fToC, parseNum, round } from '../lib/num'
import { PARAM_INFO, validateMeasurement, type Param } from '../lib/quality'
import { saveMeasurement, useData, useSettings } from '../lib/store'
import { toast } from '../lib/toast'
import type { Appearance, Odor } from '../lib/types'
import { uid } from '../lib/util'

const str = (n: number | null, dec = 2) => (n === null ? '' : String(round(n, dec)))

export default function MeasurementForm() {
  const { id } = useParams()
  const [q] = useSearchParams()
  const d = useData()
  const { tempUnit } = useSettings()
  const nav = useNavigate()
  const existing = id ? d.measurements.find((m) => m.id === id) : undefined
  const [newId] = useState(uid)
  const defaultSource = existing?.sourceId ?? (q.get('source') && d.sources.some((s) => s.id === q.get('source')) ? q.get('source')! : d.sources.length === 1 ? d.sources[0].id : '')
  const [sourceId, setSourceId] = useState(defaultSource)
  const [takenAt, setTakenAt] = useState(existing?.takenAt ?? nowLocal())
  const [raw, setRaw] = useState<Record<Param, string>>({
    ph: str(existing?.ph ?? null),
    tds: str(existing?.tds ?? null, 0),
    turbidity: str(existing?.turbidity ?? null),
    temperature: existing?.temperature != null ? str(tempUnit === 'F' ? cToF(existing.temperature) : existing.temperature, 1) : '',
  })
  const [appearance, setAppearance] = useState<Appearance>(existing?.appearance ?? '')
  const [odor, setOdor] = useState<Odor>(existing?.odor ?? '')
  const [observations, setObservations] = useState(existing?.observations ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [err, setErr] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  if (id && !existing) return <Page title="Not found" back>This record no longer exists.</Page>
  if (!d.sources.length)
    return (
      <Page title="Record measurement" back>
        <Notice>Add a water source before recording measurements.</Notice>
        <Button className="mt-4" variant="primary" onClick={() => nav('/sources/new', { replace: true })}>
          Add water source
        </Button>
      </Page>
    )

  const save = async () => {
    const parsed = Object.fromEntries((Object.keys(raw) as Param[]).map((k) => [k, parseNum(raw[k])])) as Record<Param, number | null>
    const invalid = Object.fromEntries((Object.keys(parsed) as Param[]).map((k) => [k, Number.isNaN(parsed[k])])) as Record<Param, boolean>
    const tempC = parsed.temperature === null || Number.isNaN(parsed.temperature) ? parsed.temperature : tempUnit === 'F' ? round(fToC(parsed.temperature), 2) : parsed.temperature
    const e = validateMeasurement({ sourceId, takenAt, ph: parsed.ph, tds: parsed.tds, turbidity: parsed.turbidity, temperatureC: tempC, appearance, odor, observations }, invalid)
    if (e.temperature && tempUnit === 'F' && !invalid.temperature) e.temperature = 'Must be between 23 and 212 °F.'
    setErr(e)
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('[role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50)
      return
    }
    setSaving(true)
    const rec = {
      id: existing?.id ?? newId,
      sourceId,
      takenAt,
      ph: parsed.ph,
      tds: parsed.tds === null ? null : Math.round(parsed.tds),
      turbidity: parsed.turbidity,
      temperature: tempC,
      appearance,
      odor,
      observations: observations.trim(),
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? '',
      updatedAt: '',
    }
    const ok = await saveMeasurement(rec)
    setSaving(false)
    if (ok) {
      toast(existing ? 'Record updated' : 'Measurement saved')
      nav(`/quality/r/${rec.id}`, { replace: true })
    }
  }

  const numField = (p: Param, placeholder: string, hint: string) => (
    <Label label={PARAM_INFO[p].label} hint={hint}>
      <NumberInput
        value={raw[p]}
        onChange={(v) => {
          setRaw((r) => ({ ...r, [p]: v }))
          if (err[p]) setErr((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== p)))
        }}
        unit={p === 'temperature' ? tempUnitLabel(tempUnit) : PARAM_INFO[p].unit}
        placeholder={placeholder}
        invalid={!!err[p]}
        decimal={p !== 'tds'}
        negative={p === 'temperature'}
        ariaLabel={PARAM_INFO[p].label}
      />
      <FieldError msg={err[p]} />
    </Label>
  )

  return (
    <Page title={existing ? 'Edit measurement' : 'Record measurement'} back>
      <Notice className="mb-5" icon={<Info size={18} />}>
        Enter readings from your own test equipment (meter, strips or lab report). Leave a field empty if you did not measure it.
      </Notice>
      <Label label="Water source">
        <Select value={sourceId} onChange={setSourceId} options={[{ value: '', label: 'Choose a source…' }, ...d.sources.map((s) => ({ value: s.id, label: s.name }))]} />
        <FieldError msg={err.sourceId} />
      </Label>
      <Label label="Date and time">
        <Input type="datetime-local" value={takenAt} max={nowLocal()} onChange={(e) => setTakenAt(e.target.value)} />
        <FieldError msg={err.takenAt} />
      </Label>
      <div className="grid grid-cols-2 gap-x-3">
        {numField('ph', 'e.g. 7.2', '0–14')}
        {numField('tds', 'e.g. 180', 'mg/L = ppm')}
        {numField('turbidity', 'e.g. 0.8', 'NTU')}
        {numField('temperature', tempUnit === 'F' ? 'e.g. 77' : 'e.g. 25', 'Water temperature')}
      </div>
      <Label label="Appearance">
        <Select value={appearance} onChange={setAppearance} options={APPEARANCES} />
      </Label>
      <Label label="Odor">
        <Select value={odor} onChange={setOdor} options={ODORS} />
      </Label>
      <Label label="Observations">
        <TextArea value={observations} maxLength={2000} placeholder="Taste, sediment in the glass, recent rain…" onChange={(e) => setObservations(e.target.value)} />
      </Label>
      <Label label="Notes">
        <TextArea value={notes} maxLength={2000} placeholder="Meter used, calibration, where the sample was taken…" onChange={(e) => setNotes(e.target.value)} />
      </Label>
      <FieldError msg={err.form} />
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={() => nav(-1)}>
          Cancel
        </Button>
        <Button variant="primary" className="flex-1" onClick={save} disabled={saving}>
          {existing ? 'Save changes' : 'Save measurement'}
        </Button>
      </div>
    </Page>
  )
}

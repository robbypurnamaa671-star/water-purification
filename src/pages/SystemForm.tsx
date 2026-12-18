import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { FlowDiagram } from '../components/FlowDiagram'
import { Button, Chip, FieldError, IconButton, Input, Label, Page, Section, Select, TextArea, Toggle } from '../components/ui'
import { TECHS, TEXT_MAX, tech } from '../lib/constants'
import { todayISO } from '../lib/date'
import { saveSystem, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { Stage, TechId } from '../lib/types'
import { uid } from '../lib/util'

const TEMPLATES: { name: string; stages: [TechId, string][] }[] = [
  { name: '5-stage RO + UV', stages: [['sediment', '5 µm sediment'], ['carbon', 'Carbon block pre-filter'], ['ro', 'RO membrane'], ['carbon', 'Post-carbon'], ['uv', 'UV lamp']] },
  { name: 'UF + UV', stages: [['sediment', 'Sediment pre-filter'], ['uf', 'UF membrane'], ['uv', 'UV lamp']] },
  { name: 'Sediment + carbon', stages: [['sediment', 'Sediment filter'], ['carbon', 'Carbon filter']] },
  { name: 'Gravity ceramic', stages: [['ceramic', 'Ceramic candle'], ['storage', 'Lower container']] },
  { name: 'Rainwater', stages: [['other', 'First-flush diverter'], ['storage', 'Rain tank'], ['sediment', 'Sediment filter'], ['carbon', 'Carbon filter'], ['uv', 'UV lamp']] },
]

export default function SystemForm() {
  const { id } = useParams()
  const [q] = useSearchParams()
  const d = useData()
  const nav = useNavigate()
  const existing = id ? d.systems.find((s) => s.id === id) : undefined
  const [newId] = useState(uid)
  const [name, setName] = useState(existing?.name ?? '')
  const [sourceId, setSourceId] = useState(existing?.sourceId ?? (d.sources.some((s) => s.id === q.get('source')) ? q.get('source')! : ''))
  const [description, setDescription] = useState(existing?.description ?? '')
  const [installedOn, setInstalledOn] = useState(existing?.installedOn ?? '')
  const [active, setActive] = useState(existing?.active ?? true)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [stages, setStages] = useState<Stage[]>(existing?.stages ?? [])
  const [err, setErr] = useState<Record<string, string>>({})
  if (id && !existing) return <Page title="Not found" back>This system no longer exists.</Page>

  const upd = (i: number, patch: Partial<Stage>) => setStages((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const move = (i: number, dir: -1 | 1) =>
    setStages((s) => {
      const n = [...s]
      const j = i + dir
      if (j < 0 || j >= n.length) return s
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })
  const remove = (i: number) => setStages((s) => s.filter((_, j) => j !== i))
  const add = () => setStages((s) => [...s, { id: uid(), tech: 'sediment', label: '', notes: '' }])
  const applyTemplate = (t: (typeof TEMPLATES)[number]) => {
    setStages(t.stages.map(([tech, label]) => ({ id: uid(), tech, label, notes: '' })))
    if (!name.trim()) setName(t.name)
  }

  const save = async () => {
    const e: Record<string, string> = {}
    const n = name.trim()
    if (!n) e.name = 'Give the system a name.'
    if (installedOn && installedOn > todayISO()) e.installedOn = 'The date cannot be in the future.'
    if (!stages.length) e.stages = 'Add at least one stage.'
    setErr(e)
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('[role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50)
      return
    }
    const rec = {
      id: existing?.id ?? newId,
      name: n,
      sourceId,
      description: description.trim(),
      notes: notes.trim(),
      installedOn,
      active,
      stages: stages.map((s) => ({ ...s, label: s.label.trim(), notes: s.notes.trim() })),
      createdAt: existing?.createdAt ?? '',
      updatedAt: '',
    }
    if (await saveSystem(rec)) {
      toast(existing ? 'System updated' : 'System saved')
      nav(`/systems/${rec.id}`, { replace: true })
    }
  }

  const preview = { id: 'preview', name, sourceId, description, notes, installedOn, active, stages, createdAt: '', updatedAt: '' }

  return (
    <Page title={existing ? 'Edit system' : 'New filtration system'} back>
      <Label label="System name">
        <Input value={name} maxLength={TEXT_MAX.name} placeholder="e.g. Kitchen RO, Well house" onChange={(e) => setName(e.target.value)} />
        <FieldError msg={err.name} />
      </Label>
      <Label label="Water source (optional)">
        <Select value={sourceId} onChange={setSourceId} options={[{ value: '', label: 'Not linked' }, ...d.sources.map((s) => ({ value: s.id, label: s.name }))]} />
      </Label>
      <Label label="Description">
        <Input value={description} maxLength={TEXT_MAX.short} placeholder="e.g. Under-sink drinking water" onChange={(e) => setDescription(e.target.value)} />
      </Label>
      <div className="grid grid-cols-2 gap-3">
        <Label label="Installation date">
          <Input type="date" value={installedOn} max={todayISO()} onChange={(e) => setInstalledOn(e.target.value)} />
          <FieldError msg={err.installedOn} />
        </Label>
        <div className="mb-4">
          <span className="mb-1.5 block text-sm font-medium">Status</span>
          <div className="rounded-xl border border-line px-3">
            <Toggle checked={active} onChange={setActive} label={active ? 'Active' : 'Inactive'} />
          </div>
        </div>
      </div>

      <Section title="Stages, in order of water flow">
        {!existing && stages.length === 0 && (
          <div className="mb-3">
            <p className="mb-2 text-sm text-muted">Start from a common layout, or add stages one by one.</p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <Chip key={t.name} onClick={() => applyTemplate(t)}>
                  {t.name}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <ol className="space-y-2.5">
          {stages.map((s, i) => (
            <li key={s.id} className="card-shadow rounded-2xl border border-line bg-surface p-3" style={{ borderLeft: `4px solid ${tech(s.tech).color}` }}>
              <div className="mb-2 flex items-center gap-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ background: tech(s.tech).color }}>
                  {i + 1}
                </span>
                <span className="flex-1 pl-1 text-sm font-medium">Stage {i + 1}</span>
                <IconButton label={`Move stage ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={18} />
                </IconButton>
                <IconButton label={`Move stage ${i + 1} down`} disabled={i === stages.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={18} />
                </IconButton>
                <IconButton label={`Remove stage ${i + 1}`} onClick={() => remove(i)}>
                  <Trash2 size={18} />
                </IconButton>
              </div>
              <Select value={s.tech} onChange={(v) => upd(i, { tech: v })} options={TECHS.map((t) => ({ value: t.value, label: t.label }))} />
              <Input className="mt-2" value={s.label} maxLength={TEXT_MAX.name} placeholder="Label, e.g. 5 µm PP cartridge (optional)" onChange={(e) => upd(i, { label: e.target.value })} />
              <Input className="mt-2" value={s.notes} maxLength={TEXT_MAX.short} placeholder="Notes, e.g. brand, part number (optional)" onChange={(e) => upd(i, { notes: e.target.value })} />
            </li>
          ))}
        </ol>
        <FieldError msg={err.stages} />
        <Button className="mt-3 w-full" icon={<Plus size={18} />} onClick={add} disabled={stages.length >= 20}>
          Add stage
        </Button>
      </Section>

      {stages.length > 0 && (
        <Section title="Preview">
          <FlowDiagram system={preview} source={d.sources.find((x) => x.id === sourceId)} />
        </Section>
      )}

      <Label label="Notes">
        <TextArea value={notes} maxLength={2000} placeholder="Installer, warranty, pressure, anything useful…" onChange={(e) => setNotes(e.target.value)} />
      </Label>
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={() => nav(-1)}>
          Cancel
        </Button>
        <Button variant="primary" className="flex-1" onClick={save}>
          {existing ? 'Save changes' : 'Save system'}
        </Button>
      </div>
    </Page>
  )
}

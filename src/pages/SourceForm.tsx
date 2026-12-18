import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button, Chip, FieldError, Input, Label, Page, TextArea } from '../components/ui'
import { SOURCE_TYPES, TEXT_MAX } from '../lib/constants'
import { todayISO } from '../lib/date'
import { saveSource, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { SourceType } from '../lib/types'
import { uid } from '../lib/util'

export default function SourceForm() {
  const { id } = useParams()
  const d = useData()
  const nav = useNavigate()
  const existing = id ? d.sources.find((s) => s.id === id) : undefined
  const [newId] = useState(uid)
  const [name, setName] = useState(existing?.name ?? '')
  const [type, setType] = useState<SourceType>(existing?.type ?? 'tap')
  const [location, setLocation] = useState(existing?.location ?? '')
  const [addedOn, setAddedOn] = useState(existing?.addedOn ?? todayISO())
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [err, setErr] = useState<Record<string, string>>({})
  if (id && !existing) return <Page title="Not found" back>This source no longer exists.</Page>

  const save = async () => {
    const e: Record<string, string> = {}
    const n = name.trim()
    if (!n) e.name = 'Give the source a name.'
    else if (d.sources.some((s) => s.id !== existing?.id && s.name.toLowerCase() === n.toLowerCase())) e.name = 'You already have a source with this name.'
    if (!addedOn) e.addedOn = 'Enter a date.'
    else if (addedOn > todayISO()) e.addedOn = 'The date cannot be in the future.'
    setErr(e)
    if (Object.keys(e).length) return
    const rec = { id: existing?.id ?? newId, name: n, type, location: location.trim(), addedOn, notes: notes.trim(), createdAt: existing?.createdAt ?? '', updatedAt: '' }
    if (await saveSource(rec)) {
      toast(existing ? 'Source updated' : 'Source added')
      nav(`/sources/${rec.id}`, { replace: true })
    }
  }

  return (
    <Page title={existing ? 'Edit source' : 'New water source'} back>
      <Label label="Name">
        <Input value={name} maxLength={TEXT_MAX.name} placeholder="e.g. Kitchen tap, Backyard well" onChange={(e) => setName(e.target.value)} />
        <FieldError msg={err.name} />
      </Label>
      <Label label="Source type" group>
        <div className="flex flex-wrap gap-2">
          {SOURCE_TYPES.map((t) => (
            <Chip key={t.value} active={type === t.value} onClick={() => setType(t.value)}>
              <span aria-hidden>{t.emoji}</span> {t.label}
            </Chip>
          ))}
        </div>
      </Label>
      <Label label="Location or description">
        <Input value={location} maxLength={TEXT_MAX.short} placeholder="e.g. Ground floor, 20 m deep bore well" onChange={(e) => setLocation(e.target.value)} />
      </Label>
      <Label label="Date added">
        <Input type="date" value={addedOn} max={todayISO()} onChange={(e) => setAddedOn(e.target.value)} />
        <FieldError msg={err.addedOn} />
      </Label>
      <Label label="Notes">
        <TextArea value={notes} maxLength={2000} placeholder="Supplier, known issues, last lab test…" onChange={(e) => setNotes(e.target.value)} />
      </Label>
      <div className="mt-4 flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={() => nav(-1)}>
          Cancel
        </Button>
        <Button variant="primary" className="flex-1" onClick={save}>
          {existing ? 'Save changes' : 'Add source'}
        </Button>
      </div>
    </Page>
  )
}

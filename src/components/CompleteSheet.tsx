// "Mark maintenance as completed" sheet, opened from anywhere through lib/sheets.
import { useState } from 'react'
import { MAINT_KINDS, maintKind } from '../lib/constants'
import { fmtDate, todayISO } from '../lib/date'
import { fmtInterval, nextDue } from '../lib/maintenance'
import { closeComplete, useCompleteSheet } from '../lib/sheets'
import { completeMaintenance, useData } from '../lib/store'
import { toast } from '../lib/toast'
import type { MaintenanceKind } from '../lib/types'
import { uid } from '../lib/util'
import { Button, Chip, FieldError, Input, Label, Sheet, TextArea, Toggle } from './ui'

export default function CompleteSheetHost() {
  const s = useCompleteSheet()
  return s ? <CompleteSheet key={s.key} filterId={s.filterId} /> : null
}

function CompleteSheet({ filterId }: { filterId: string }) {
  const { filters } = useData()
  const f = filters.find((x) => x.id === filterId)
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [kind, setKind] = useState<MaintenanceKind>('replacement')
  const [notes, setNotes] = useState('')
  const [reset, setReset] = useState(true)
  const [dueManual, setDueManual] = useState<string | null>(null)
  const [err, setErr] = useState<Record<string, string>>({})
  const [id] = useState(uid)

  if (!f) return null
  // Follows the service date until the user picks a different due date.
  const due = dueManual ?? (date ? nextDue(date, f.intervalN, f.intervalUnit) : '')
  const save = async () => {
    const e: Record<string, string> = {}
    if (!date) e.date = 'Enter the date the work was done.'
    else if (date > today) e.date = 'The date cannot be in the future.'
    if (reset && (!due || due <= date)) e.due = 'The next due date must be after the service date.'
    setErr(e)
    if (Object.keys(e).length) return
    const ok = await completeMaintenance({ id, filterId: f.id, date, kind, notes: notes.trim(), nextDueOn: reset ? due : '', createdAt: '' })
    if (ok) {
      closeComplete()
      toast(`${maintKind(kind)}: ${f.name}${reset ? ` · next due ${fmtDate(due)}` : ''}`)
    }
  }

  return (
    <Sheet
      open
      onClose={closeComplete}
      title={`Complete: ${f.name}`}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={closeComplete}>
            Cancel
          </Button>
          <Button variant="primary" className="flex-1" onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <Label label="What was done?" group>
        <div className="flex flex-wrap gap-2">
          {MAINT_KINDS.map((k) => (
            <Chip key={k.value} active={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </Chip>
          ))}
        </div>
      </Label>
      <Label label="Date completed">
        <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        <FieldError msg={err.date} />
      </Label>
      <div className="mb-3 rounded-xl border border-line px-3">
        <Toggle checked={reset} onChange={setReset} label="Start the next cycle" hint={`Schedule the next service ${fmtInterval(f.intervalN, f.intervalUnit)} from this date`} />
      </div>
      {reset && (
        <Label label="Next due date" hint="Adjust it if the manufacturer, your water use or local conditions call for a different date.">
          <Input
            type="date"
            value={due}
            min={date}
            onChange={(e) => setDueManual(e.target.value)}
          />
          <FieldError msg={err.due} />
        </Label>
      )}
      <Label label="Notes (optional)">
        <TextArea value={notes} maxLength={2000} placeholder="Part number, pressure, what you noticed…" onChange={(e) => setNotes(e.target.value)} />
      </Label>
    </Sheet>
  )
}

import { AlertTriangle, Pencil, ShieldAlert, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { SourceIcon } from '../components/bits'
import { Button, Card, IconButton, Notice, Page, Section, confirmDialog } from '../components/ui'
import { appearanceLabel, odorLabel } from '../lib/constants'
import { fmtDateTime } from '../lib/date'
import { fmtParam } from '../lib/format'
import { PARAM_INFO, PARAMS, attentionNotes, rangeState } from '../lib/quality'
import { deleteMeasurement, saveMeasurement, useData, useSettings } from '../lib/store'
import { toast } from '../lib/toast'

export default function MeasurementDetail() {
  const { id } = useParams()
  const d = useData()
  const { tempUnit } = useSettings()
  const nav = useNavigate()
  const m = d.measurements.find((x) => x.id === id)
  if (!m) return <Page title="Record not found" back>This record was deleted.</Page>
  const src = d.sources.find((s) => s.id === m.sourceId)
  const notes = attentionNotes(m)

  const del = async () => {
    if (!(await confirmDialog({ title: 'Delete this record?', text: `${src?.name ?? ''}, ${fmtDateTime(m.takenAt)}. This cannot be undone.`, confirm: 'Delete', danger: true }))) return
    const copy = m
    nav(-1)
    await deleteMeasurement(m.id)
    toast('Record deleted', 'ok', { label: 'Undo', run: () => saveMeasurement(copy) })
  }

  return (
    <Page
      title="Measurement"
      subtitle={fmtDateTime(m.takenAt)}
      back
      actions={
        <>
          <IconButton label="Edit" onClick={() => nav(`/quality/r/${m.id}/edit`)}>
            <Pencil size={20} />
          </IconButton>
          <IconButton label="Delete" onClick={del}>
            <Trash2 size={20} />
          </IconButton>
        </>
      }
    >
      <Card className="mb-4" onClick={src ? () => nav(`/sources/${src.id}`) : undefined}>
        <div className="flex items-center gap-3">
          <SourceIcon source={src} />
          <div>
            <div className="font-semibold">{src?.name}</div>
            <div className="text-xs text-muted">{fmtDateTime(m.takenAt)}</div>
          </div>
        </div>
      </Card>
      {notes.map((n) => (
        <Notice key={n} tone="danger" className="mb-3" icon={<AlertTriangle size={18} />}>
          {n}
        </Notice>
      ))}
      <Section title="Readings">
        <div className="grid grid-cols-2 gap-2.5">
          {PARAMS.map((p) => {
            const st = rangeState(p, m[p])
            return (
              <div key={p} className="card-shadow rounded-2xl border border-line bg-surface p-3.5">
                <div className="text-xs text-muted">{PARAM_INFO[p].label}</div>
                <div className="mt-0.5 text-xl font-bold">{fmtParam(m, p, tempUnit)}</div>
                {st !== 'none' && (
                  <div className={`mt-1 flex items-center gap-1 text-xs ${st === 'out' ? 'text-warn' : 'text-muted'}`}>
                    {st === 'out' && <AlertTriangle size={12} />}
                    {st === 'out' ? 'Outside' : 'Within'} reference {PARAM_INFO[p].band?.label}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Section>
      <Section title="Observations">
        <Card>
          <dl className="space-y-2 text-sm">
            <Row k="Appearance" v={appearanceLabel(m.appearance) || '—'} />
            <Row k="Odor" v={m.odor ? odorLabel(m.odor) : '—'} />
            {m.observations && <Row k="Observations" v={m.observations} />}
            {m.notes && <Row k="Notes" v={m.notes} />}
          </dl>
        </Card>
      </Section>
      <Notice tone="warn" icon={<ShieldAlert size={18} />}>
        "Within reference" only describes taste, appearance and equipment performance. These readings cannot show whether this water is safe to drink; a certified laboratory test can.
      </Notice>
      <div className="mt-5 flex gap-2">
        <Button className="flex-1" icon={<Pencil size={16} />} onClick={() => nav(`/quality/r/${m.id}/edit`)}>
          Edit
        </Button>
        <Button className="flex-1" variant="danger" icon={<Trash2 size={16} />} onClick={del}>
          Delete
        </Button>
      </div>
    </Page>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-28 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 flex-1 whitespace-pre-wrap break-words">{v}</dd>
    </div>
  )
}

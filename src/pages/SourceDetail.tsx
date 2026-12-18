import { ClipboardPlus, Filter, Pencil, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router'
import { MeasurementRow, SourceIcon } from '../components/bits'
import { FlowStrip } from '../components/FlowDiagram'
import { Button, Card, Empty, IconButton, Page, Section, Stat, confirmDialog } from '../components/ui'
import { sourceType } from '../lib/constants'
import { fmtDate } from '../lib/date'
import { fmtNum } from '../lib/num'
import { series, sortByTimeDesc, stats } from '../lib/quality'
import { deleteSource, useData } from '../lib/store'
import { toast } from '../lib/toast'

export default function SourceDetail() {
  const { id } = useParams()
  const d = useData()
  const nav = useNavigate()
  const s = d.sources.find((x) => x.id === id)
  const ms = useMemo(() => sortByTimeDesc(d.measurements.filter((m) => m.sourceId === id)), [d.measurements, id])
  if (!s) return <Page title="Source not found" back>This source was deleted.</Page>
  const systems = d.systems.filter((x) => x.sourceId === s.id)
  const tds = stats(series(ms, 'tds'))
  const ph = stats(series(ms, 'ph'))

  const del = async () => {
    const ok = await confirmDialog({
      title: `Delete "${s.name}"?`,
      text: ms.length
        ? `Its ${ms.length} measurement record${ms.length === 1 ? '' : 's'} will also be deleted. Linked systems are kept but unlinked. Export a backup first if you may need them.`
        : 'Linked systems are kept but unlinked.',
      confirm: 'Delete',
      danger: true,
    })
    if (!ok) return
    nav('/sources', { replace: true })
    if (await deleteSource(s.id)) toast('Source deleted')
  }

  return (
    <Page
      title={s.name}
      subtitle={sourceType(s.type).label}
      back
      actions={
        <>
          <IconButton label="Edit source" onClick={() => nav(`/sources/${s.id}/edit`)}>
            <Pencil size={20} />
          </IconButton>
          <IconButton label="Delete source" onClick={del}>
            <Trash2 size={20} />
          </IconButton>
        </>
      }
    >
      <Card className="mb-4">
        <div className="flex items-center gap-3">
          <SourceIcon source={s} size={48} />
          <div className="min-w-0">
            <div className="text-lg font-semibold">{s.name}</div>
            <div className="text-sm text-muted">{s.location || sourceType(s.type).label}</div>
            <div className="text-xs text-muted">Added {fmtDate(s.addedOn)}</div>
          </div>
        </div>
        {s.notes && <p className="mt-3 whitespace-pre-wrap text-sm">{s.notes}</p>}
      </Card>
      <div className="mb-6 grid grid-cols-3 gap-2.5">
        <Stat label="Records" value={ms.length} />
        <Stat label="Avg TDS" value={fmtNum(tds.avg, 0)} sub={tds.count ? 'mg/L' : 'no data'} />
        <Stat label="Avg pH" value={fmtNum(ph.avg, 2)} sub={ph.count ? `${ph.count} readings` : 'no data'} />
      </div>
      <div className="mb-6 flex gap-2">
        <Button variant="primary" className="flex-1" icon={<ClipboardPlus size={18} />} onClick={() => nav(`/quality/new?source=${s.id}`)}>
          Record
        </Button>
        <Button className="flex-1" onClick={() => nav(`/quality?tab=trends&source=${s.id}`)} disabled={!ms.length}>
          View trends
        </Button>
      </div>
      <Section title="Filtration systems" action={<Button size="sm" variant="ghost" onClick={() => nav(`/systems/new?source=${s.id}`)}>Add</Button>}>
        {systems.length ? (
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {systems.map((x) => (
              <button key={x.id} type="button" onClick={() => nav(`/systems/${x.id}`)} className="block w-full px-4 py-3 text-left active:bg-surface-2">
                <span className="mb-1 block font-medium">{x.name}</span>
                <FlowStrip system={x} />
              </button>
            ))}
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Filter size={16} /> No systems linked to this source.
          </p>
        )}
      </Section>
      <Section title="Measurements">
        {ms.length ? (
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {ms.slice(0, 20).map((m) => (
              <MeasurementRow key={m.id} m={m} showSource={false} />
            ))}
            {ms.length > 20 && (
              <button type="button" className="w-full px-4 py-3 text-sm font-medium text-accent-strong dark:text-accent" onClick={() => nav(`/quality?source=${s.id}`)}>
                See all {ms.length} records
              </button>
            )}
          </div>
        ) : (
          <Empty title="No measurements yet" text="Record your first reading for this source." />
        )}
      </Section>
    </Page>
  )
}

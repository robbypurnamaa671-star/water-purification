import { BookOpen, CheckCircle2, Pencil, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { StatusBadge, statusTone } from '../components/bits'
import { Button, Card, Empty, IconButton, Page, ProgressBar, Section, confirmDialog } from '../components/ui'
import { maintKind, tech } from '../lib/constants'
import { fmtDate, relDays, todayISO } from '../lib/date'
import { STATUS_INFO, cycleProgress, cycleStart, daysLeft, filterStatus, fmtInterval } from '../lib/maintenance'
import { openComplete } from '../lib/sheets'
import { deleteFilter, deleteMaintenance, putMaintenance, useData, useSettings } from '../lib/store'
import { toast } from '../lib/toast'

export default function FilterDetail() {
  const { id } = useParams()
  const d = useData()
  const { upcomingDays } = useSettings()
  const nav = useNavigate()
  const f = d.filters.find((x) => x.id === id)
  if (!f) return <Page title="Component not found" back>This component was deleted.</Page>
  const today = todayISO()
  const st = filterStatus(f, upcomingDays, today)
  const left = daysLeft(f, today)
  const sys = d.systems.find((s) => s.id === f.systemId)
  const stage = sys?.stages.find((s) => s.id === f.stageId)
  const history = d.maintenance.filter((m) => m.filterId === f.id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const t = tech(f.tech)

  const del = async () => {
    const ok = await confirmDialog({
      title: `Delete "${f.name}"?`,
      text: history.length ? `Its ${history.length} maintenance record(s) will also be deleted.` : 'This cannot be undone.',
      confirm: 'Delete',
      danger: true,
    })
    if (!ok) return
    nav('/maintenance', { replace: true })
    if (await deleteFilter(f.id)) toast('Component deleted')
  }
  const delRec = async (rid: string) => {
    const rec = history.find((r) => r.id === rid)
    if (!rec) return
    if (!(await confirmDialog({ title: 'Delete this history entry?', text: 'The current schedule is not changed.', confirm: 'Delete', danger: true }))) return
    if (await deleteMaintenance(rid)) toast('Entry deleted', 'ok', { label: 'Undo', run: () => putMaintenance(rec) })
  }

  return (
    <Page
      title={f.name}
      subtitle={t.label}
      back
      actions={
        <>
          <IconButton label="Edit component" onClick={() => nav(`/maintenance/${f.id}/edit`)}>
            <Pencil size={20} />
          </IconButton>
          <IconButton label="Delete component" onClick={del}>
            <Trash2 size={20} />
          </IconButton>
        </>
      }
    >
      <Card className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-muted">Next service</div>
            <div className="text-xl font-bold">{fmtDate(f.dueOn)}</div>
            <div className="text-sm text-muted">{left < 0 ? `${-left} days overdue` : relDays(left)}</div>
          </div>
          <StatusBadge status={st} />
        </div>
        <ProgressBar className="mt-4" pct={cycleProgress(f, d.maintenance, today)} tone={statusTone(st) as 'good'} />
        <div className="mt-1.5 flex justify-between text-xs text-muted">
          <span>Cycle started {fmtDate(cycleStart(f, d.maintenance))}</span>
          <span>{STATUS_INFO[st].help}</span>
        </div>
        <Button variant="primary" className="mt-4 w-full" icon={<CheckCircle2 size={18} />} onClick={() => openComplete(f.id)}>
          Mark maintenance as completed
        </Button>
      </Card>

      <Section title="Details">
        <Card>
          <dl className="space-y-2 text-sm">
            <Row k="Interval" v={fmtInterval(f.intervalN, f.intervalUnit)} />
            <Row k="Based on" v={f.basis || 'Not specified'} />
            <Row k="Installed / replaced" v={fmtDate(f.installedOn)} />
            <Row k="System" v={sys ? `${sys.name}${stage ? ` · stage ${sys.stages.indexOf(stage) + 1}` : ''}` : 'Standalone'} onClick={sys ? () => nav(`/systems/${sys.id}`) : undefined} />
            {f.notes && <Row k="Notes" v={f.notes} />}
          </dl>
        </Card>
      </Section>

      <Section title={`History (${history.length})`}>
        {history.length ? (
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {history.map((r) => (
              <div key={r.id} className="flex items-start gap-3 px-4 py-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">
                    {maintKind(r.kind)} · {fmtDate(r.date)}
                  </div>
                  {r.nextDueOn && <div className="text-xs text-muted">Next due set to {fmtDate(r.nextDueOn)}</div>}
                  {r.notes && <div className="mt-0.5 whitespace-pre-wrap text-sm text-muted">{r.notes}</div>}
                </div>
                <IconButton label="Delete entry" onClick={() => delRec(r.id)}>
                  <Trash2 size={17} />
                </IconButton>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="No maintenance recorded" text="Completed replacements, cleaning and inspections will be listed here." />
        )}
      </Section>
      {t.library && (
        <Button variant="ghost" className="w-full" icon={<BookOpen size={18} />} onClick={() => nav(`/library/${t.library}`)}>
          Maintenance tips for {t.label.toLowerCase()}
        </Button>
      )}
    </Page>
  )
}

function Row({ k, v, onClick }: { k: string; v: string; onClick?: () => void }) {
  return (
    <div className="flex gap-3">
      <dt className="w-32 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 flex-1 whitespace-pre-wrap break-words">
        {onClick ? (
          <button type="button" className="text-left font-medium text-accent-strong underline-offset-2 hover:underline dark:text-accent" onClick={onClick}>
            {v}
          </button>
        ) : (
          v
        )}
      </dd>
    </div>
  )
}

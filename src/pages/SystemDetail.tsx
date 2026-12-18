import { BookOpen, Copy, Info, Pencil, ShieldAlert, Trash2, Wrench } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { StatusBadge } from '../components/bits'
import { FlowDiagram } from '../components/FlowDiagram'
import { Badge, Button, Card, IconButton, Notice, Page, Section, confirmDialog } from '../components/ui'
import { tech } from '../lib/constants'
import { fmtDate, todayISO } from '../lib/date'
import { filterStatus } from '../lib/maintenance'
import { saveSystem, deleteSystem, useData, useSettings } from '../lib/store'
import { SYSTEM_DISCLAIMER, systemHints } from '../lib/systems'
import { toast } from '../lib/toast'
import { uid } from '../lib/util'

export default function SystemDetail() {
  const { id } = useParams()
  const d = useData()
  const { upcomingDays } = useSettings()
  const nav = useNavigate()
  const s = d.systems.find((x) => x.id === id)
  if (!s) return <Page title="System not found" back>This system was deleted.</Page>
  const src = d.sources.find((x) => x.id === s.sourceId)
  const comps = d.filters.filter((f) => f.systemId === s.id)
  const hints = systemHints(s, src?.type)
  const today = todayISO()

  const del = async () => {
    const ok = await confirmDialog({
      title: `Delete "${s.name}"?`,
      text: comps.length ? `Its ${comps.length} tracked component(s) and their history are kept as standalone items in Maintenance.` : 'This cannot be undone.',
      confirm: 'Delete',
      danger: true,
    })
    if (!ok) return
    nav('/systems', { replace: true })
    if (await deleteSystem(s.id)) toast('System deleted')
  }
  const duplicate = async () => {
    const copy = { ...s, id: uid(), name: `${s.name} (copy)`.slice(0, 80), stages: s.stages.map((x) => ({ ...x, id: uid() })), createdAt: '', updatedAt: '' }
    if (await saveSystem(copy)) {
      toast('System duplicated')
      nav(`/systems/${copy.id}/edit`, { replace: true })
    }
  }

  return (
    <Page
      title={s.name}
      subtitle={s.description || `${s.stages.length} stages`}
      back
      actions={
        <>
          <IconButton label="Edit system" onClick={() => nav(`/systems/${s.id}/edit`)}>
            <Pencil size={20} />
          </IconButton>
          <IconButton label="Delete system" onClick={del}>
            <Trash2 size={20} />
          </IconButton>
        </>
      }
    >
      <Card className="mb-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={s.active ? 'aqua' : 'muted'}>{s.active ? 'Active' : 'Inactive'}</Badge>
          {s.installedOn && <Badge>Installed {fmtDate(s.installedOn)}</Badge>}
          {src && <Badge>{src.name}</Badge>}
        </div>
        <FlowDiagram system={s} source={src} />
      </Card>

      <Section title="Stages">
        <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {s.stages.map((st, i) => {
            const t = tech(st.tech)
            const f = comps.find((c) => c.stageId === st.id)
            return (
              <div key={st.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ background: t.color }}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{st.label || t.label}</div>
                  <div className="truncate text-xs text-muted">{st.notes || t.label}</div>
                </div>
                {f ? (
                  <button type="button" onClick={() => nav(`/maintenance/${f.id}`)} aria-label={`Maintenance for ${f.name}`}>
                    <StatusBadge status={filterStatus(f, upcomingDays, today)} />
                  </button>
                ) : (
                  <Button size="sm" variant="ghost" icon={<Wrench size={15} />} onClick={() => nav(`/maintenance/new?system=${s.id}&stage=${st.id}`)}>
                    Track
                  </Button>
                )}
                {t.library && (
                  <IconButton label={`Learn about ${t.label}`} onClick={() => nav(`/library/${t.library}`)}>
                    <BookOpen size={18} />
                  </IconButton>
                )}
              </div>
            )
          })}
        </div>
      </Section>

      {comps.some((c) => !c.stageId) && (
        <Section title="Other tracked components">
          <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {comps
              .filter((c) => !c.stageId)
              .map((c) => (
                <button key={c.id} type="button" onClick={() => nav(`/maintenance/${c.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                  <StatusBadge status={filterStatus(c, upcomingDays, today)} />
                </button>
              ))}
          </div>
        </Section>
      )}

      {hints.length > 0 && (
        <Section title="Things to consider">
          <div className="space-y-2.5">
            {hints.map((h) => (
              <Notice key={h.text} tone={h.tone === 'warn' ? 'warn' : 'info'} icon={<Info size={18} />}>
                {h.text}
              </Notice>
            ))}
          </div>
        </Section>
      )}
      <Notice tone="warn" className="mb-5" icon={<ShieldAlert size={18} />}>
        {SYSTEM_DISCLAIMER}
      </Notice>

      {s.notes && (
        <Section title="Notes">
          <Card>
            <p className="whitespace-pre-wrap text-sm">{s.notes}</p>
          </Card>
        </Section>
      )}

      <div className="flex gap-2">
        <Button className="flex-1" icon={<Copy size={16} />} onClick={duplicate}>
          Duplicate
        </Button>
        <Button className="flex-1" icon={<Wrench size={16} />} onClick={() => nav(`/maintenance/new?system=${s.id}`)}>
          Add component
        </Button>
      </div>
    </Page>
  )
}

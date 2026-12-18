import { Filter, Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { FlowStrip } from '../components/FlowDiagram'
import { Badge, Button, Card, Empty, IconButton, Page } from '../components/ui'
import { fmtDate } from '../lib/date'
import { useData } from '../lib/store'

export default function Systems() {
  const d = useData()
  const nav = useNavigate()
  const list = [...d.systems].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))
  return (
    <Page
      title="Filtration"
      subtitle="Your filtration system plans"
      actions={
        <IconButton label="New system" onClick={() => nav('/systems/new')}>
          <Plus size={22} />
        </IconButton>
      }
    >
      {list.length === 0 ? (
        <Empty
          icon={<Filter size={30} />}
          title="No systems yet"
          text="Map out a filtration setup stage by stage, like sediment → carbon → RO → post-carbon → UV."
          action={<Button variant="primary" onClick={() => nav('/systems/new')}>Plan a system</Button>}
        />
      ) : (
        <div className="space-y-3">
          {list.map((s) => {
            const src = d.sources.find((x) => x.id === s.sourceId)
            const comps = d.filters.filter((f) => f.systemId === s.id).length
            return (
              <Card key={s.id} onClick={() => nav(`/systems/${s.id}`)}>
                <div className="mb-1 flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {src ? src.name : 'No source linked'}
                      {s.installedOn && ` · installed ${fmtDate(s.installedOn)}`}
                    </span>
                  </span>
                  <Badge tone={s.active ? 'aqua' : 'muted'}>{s.active ? 'Active' : 'Inactive'}</Badge>
                </div>
                <div className="mt-2">
                  <FlowStrip system={s} />
                </div>
                <div className="mt-2 text-xs text-muted">
                  {s.stages.length} stage{s.stages.length === 1 ? '' : 's'} · {comps} tracked component{comps === 1 ? '' : 's'}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </Page>
  )
}

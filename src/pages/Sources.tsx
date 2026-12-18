import { MapPin, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { SourceIcon } from '../components/bits'
import { Button, Empty, IconButton, Page } from '../components/ui'
import { sourceType } from '../lib/constants'
import { fmtDate } from '../lib/date'
import { latestBySource } from '../lib/quality'
import { useData } from '../lib/store'

export default function Sources() {
  const d = useData()
  const nav = useNavigate()
  const latest = useMemo(() => latestBySource(d.measurements), [d.measurements])
  const counts = useMemo(() => {
    const c = new Map<string, number>()
    for (const m of d.measurements) c.set(m.sourceId, (c.get(m.sourceId) ?? 0) + 1)
    return c
  }, [d.measurements])
  return (
    <Page
      title="Water Sources"
      back
      actions={
        <IconButton label="Add water source" onClick={() => nav('/sources/new')}>
          <Plus size={22} />
        </IconButton>
      }
    >
      {d.sources.length === 0 ? (
        <Empty
          icon={<MapPin size={30} />}
          title="No water sources yet"
          text="A source is where water comes from: your tap, a well, a rain tank or a storage container."
          action={<Button variant="primary" onClick={() => nav('/sources/new')}>Add water source</Button>}
        />
      ) : (
        <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {[...d.sources]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((s) => {
              const l = latest.get(s.id)
              const n = counts.get(s.id) ?? 0
              return (
                <button key={s.id} type="button" onClick={() => nav(`/sources/${s.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
                  <SourceIcon source={s} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {sourceType(s.type).label}
                      {s.location && ` · ${s.location}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-muted">
                    <span className="block font-medium text-ink">
                      {n} record{n === 1 ? '' : 's'}
                    </span>
                    {l ? `last ${fmtDate(l.takenAt.slice(0, 10))}` : 'none yet'}
                  </span>
                </button>
              )
            })}
        </div>
      )}
    </Page>
  )
}

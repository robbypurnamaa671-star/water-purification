import { useNavigate } from 'react-router'
import { MenuRow, Notice, Page } from '../components/ui'
import { METHODS } from '../content/library'
import { TECHS } from '../lib/constants'

export default function Library() {
  const nav = useNavigate()
  return (
    <Page title="Knowledge Library" subtitle={`${METHODS.length} purification methods`} back>
      <Notice tone="tip" className="mb-4">
        Every method has limits. Real performance depends on the specific product and its independent certification, your water and maintenance.
      </Notice>
      <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {METHODS.map((m) => {
          const color = TECHS.find((t) => t.library === m.id)?.color ?? '#0e9488'
          return (
            <MenuRow
              key={m.id}
              icon={<span className="block h-3.5 w-3.5 rounded-full" style={{ background: color }} />}
              title={m.name}
              sub={m.tagline}
              onClick={() => nav(`/library/${m.id}`)}
            />
          )
        })}
      </div>
    </Page>
  )
}

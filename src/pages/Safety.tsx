import { ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router'
import { MenuRow, Page, Section } from '../components/ui'
import { SAFETY, SAFETY_RULES } from '../content/safety'

export default function Safety() {
  const nav = useNavigate()
  return (
    <Page title="Water Safety Guide" back>
      <div className="mb-6 rounded-2xl border border-warn/30 bg-warn/10 p-4">
        <div className="mb-2 flex items-center gap-2 font-semibold">
          <ShieldAlert size={20} className="text-warn" /> Five things to always remember
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
          {SAFETY_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </div>
      <Section title="Topics">
        <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {SAFETY.map((t) => (
            <MenuRow key={t.id} title={t.title} sub={t.summary} onClick={() => nav(`/safety/${t.id}`)} />
          ))}
        </div>
      </Section>
      <p className="text-xs text-muted">General educational information. Follow advice from your local health authority and water provider, especially during advisories or emergencies.</p>
    </Page>
  )
}

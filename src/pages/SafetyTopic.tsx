import { AlertTriangle, Lightbulb } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { Button, Card, Notice, Page } from '../components/ui'
import { SAFETY, safetyTopic } from '../content/safety'

export default function SafetyTopic() {
  const { id } = useParams()
  const nav = useNavigate()
  const t = safetyTopic(id ?? '')
  if (!t) return <Page title="Not found" back>This topic does not exist.</Page>
  const next = SAFETY[SAFETY.indexOf(t) + 1]
  return (
    <Page title={t.title} back>
      <p className="mb-4 text-[15px] text-muted">{t.summary}</p>
      <div className="space-y-3">
        {t.blocks.map((b, i) =>
          'warn' in b ? (
            <Notice key={i} tone="danger" icon={<AlertTriangle size={18} />}>
              {b.warn}
            </Notice>
          ) : 'tip' in b ? (
            <Notice key={i} tone="tip" icon={<Lightbulb size={18} />}>
              {b.tip}
            </Notice>
          ) : 'list' in b ? (
            <Card key={i}>
              <ul className="prose-water text-sm">
                {b.list.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Card>
          ) : (
            <p key={i} className="px-1 text-sm leading-relaxed">
              {b.p}
            </p>
          ),
        )}
      </div>
      {next && (
        <Button className="mt-6 w-full" onClick={() => nav(`/safety/${next.id}`, { replace: true })}>
          Next: {next.title}
        </Button>
      )}
    </Page>
  )
}

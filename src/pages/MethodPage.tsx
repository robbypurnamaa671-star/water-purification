import { AlertTriangle, Check, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button, Card, Notice, Page, Section } from '../components/ui'
import { METHODS, method } from '../content/library'

function List({ items, icon }: { items: string[]; icon: ReactNode }) {
  return (
    <ul className="space-y-1.5">
      {items.map((i) => (
        <li key={i} className="flex gap-2 text-sm leading-relaxed">
          <span className="mt-0.5 shrink-0">{icon}</span>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  )
}

export default function MethodPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const m = method(id ?? '')
  if (!m) return <Page title="Not found" back>This topic does not exist.</Page>
  const idx = METHODS.indexOf(m)
  const prev = METHODS[idx - 1]
  const next = METHODS[idx + 1]
  return (
    <Page title={m.name} back>
      <p className="mb-4 text-[15px] text-muted">{m.tagline}</p>
      <Section title="How it works">
        <Card>
          <div className="prose-water text-sm">
            {m.how.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Card>
      </Section>
      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Can help reduce">
          <Card className="h-full">
            <List items={m.reduces} icon={<Check size={16} className="text-good" />} />
          </Card>
        </Section>
        <Section title="Cannot reliably remove">
          <Card className="h-full">
            <List items={m.notReliable} icon={<X size={16} className="text-danger" />} />
          </Card>
        </Section>
        <Section title="Advantages">
          <Card className="h-full">
            <List items={m.pros} icon={<Plus size={16} className="text-good" />} />
          </Card>
        </Section>
        <Section title="Disadvantages">
          <Card className="h-full">
            <List items={m.cons} icon={<Minus size={16} className="text-warn" />} />
          </Card>
        </Section>
      </div>
      <Section title="Typical applications">
        <Card>
          <List items={m.applications} icon={<span className="block h-1.5 w-1.5 translate-y-1.5 rounded-full bg-accent" />} />
        </Card>
      </Section>
      <Section title="Maintenance">
        <Card>
          <List items={m.maintenance} icon={<span className="block h-1.5 w-1.5 translate-y-1.5 rounded-full bg-aqua" />} />
        </Card>
      </Section>
      <Section title="Important limitations">
        {m.limitations.map((l) => (
          <Notice key={l} tone="warn" className="mb-2" icon={<AlertTriangle size={18} />}>
            {l}
          </Notice>
        ))}
      </Section>
      <Section title="When it is a good fit">
        <Card>
          <List items={m.recommended} icon={<Check size={16} className="text-accent" />} />
        </Card>
      </Section>
      <div className="flex gap-2">
        {prev ? (
          <Button className="flex-1 justify-start" variant="ghost" icon={<ChevronLeft size={18} />} onClick={() => nav(`/library/${prev.id}`, { replace: true })}>
            <span className="truncate">{prev.name}</span>
          </Button>
        ) : (
          <span className="flex-1" />
        )}
        {next && (
          <Button className="flex-1 flex-row-reverse justify-start" variant="ghost" icon={<ChevronRight size={18} />} onClick={() => nav(`/library/${next.id}`, { replace: true })}>
            <span className="truncate">{next.name}</span>
          </Button>
        )}
      </div>
    </Page>
  )
}

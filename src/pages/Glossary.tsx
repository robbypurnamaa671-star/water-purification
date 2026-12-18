import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Empty, IconButton, Page } from '../components/ui'
import { GLOSSARY } from '../content/glossary'

export default function Glossary() {
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term))
    if (!s) return sorted
    // Term matches first, then matches in synonyms and definitions.
    const hit = (t: (typeof GLOSSARY)[number]) => (t.term.toLowerCase().includes(s) ? 0 : (t.aka ?? '').toLowerCase().includes(s) ? 1 : t.def.toLowerCase().includes(s) ? 2 : 3)
    return sorted.filter((t) => hit(t) < 3).sort((a, b) => hit(a) - hit(b))
  }, [q])
  return (
    <Page title="Glossary" subtitle={`${GLOSSARY.length} terms`} back>
      <div className="sticky top-[calc(56px+var(--sat))] z-10 -mx-4 mb-3 bg-bg/95 px-4 pb-2 backdrop-blur">
        <div className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-accent">
          <Search size={18} className="text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms, e.g. TDS, micron" aria-label="Search glossary" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          {q && (
            <IconButton label="Clear search" className="-mr-2 h-9 w-9" onClick={() => setQ('')}>
              <X size={16} />
            </IconButton>
          )}
        </div>
      </div>
      {list.length ? (
        <dl className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.map((t) => (
            <div key={t.term} className="px-4 py-3">
              <dt className="font-semibold">{t.term}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-muted">{t.def}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <Empty title="No matching terms" text={`Nothing found for "${q}".`} />
      )}
    </Page>
  )
}

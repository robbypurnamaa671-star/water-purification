import { BookA, BookOpen, Calculator, FileBarChart, MapPin, Settings, ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router'
import { MenuRow, Page } from '../components/ui'
import { useData } from '../lib/store'

export default function More() {
  const nav = useNavigate()
  const d = useData()
  const items = [
    { to: '/sources', icon: <MapPin size={20} />, title: 'Water Sources', sub: `${d.sources.length} source${d.sources.length === 1 ? '' : 's'}` },
    { to: '/library', icon: <BookOpen size={20} />, title: 'Knowledge Library', sub: 'How each purification method works' },
    { to: '/safety', icon: <ShieldAlert size={20} />, title: 'Water Safety Guide', sub: 'Contaminants, storage and lab testing' },
    { to: '/calculators', icon: <Calculator size={20} />, title: 'Calculators', sub: 'Usage, capacity, RO output, storage, replacement' },
    { to: '/glossary', icon: <BookA size={20} />, title: 'Glossary', sub: 'Water treatment terms explained' },
    { to: '/reports', icon: <FileBarChart size={20} />, title: 'Reports & Data', sub: 'Summaries, CSV export, backup and restore' },
    { to: '/settings', icon: <Settings size={20} />, title: 'Settings', sub: 'Theme, units, reminders window, about' },
  ]
  return (
    <Page title="More">
      <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {items.map((i) => (
          <MenuRow key={i.to} icon={i.icon} title={i.title} sub={i.sub} onClick={() => nav(i.to)} />
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-muted">Water Purification · works offline · data stays on this device</p>
    </Page>
  )
}

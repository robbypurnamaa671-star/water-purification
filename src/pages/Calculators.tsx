import { CalendarClock, Container, Droplet, Gauge, Waves } from 'lucide-react'
import { useNavigate } from 'react-router'
import { MenuRow, Notice, Page } from '../components/ui'

export const CALCS = [
  { id: 'usage', title: 'Water Usage', sub: 'Daily, weekly and monthly consumption', icon: Droplet },
  { id: 'capacity', title: 'Filtration Capacity', sub: 'How long a filter lasts at your usage', icon: Gauge },
  { id: 'ro', title: 'RO Water Production', sub: 'Purified output and wastewater', icon: Waves },
  { id: 'storage', title: 'Water Storage', sub: 'Storage needed for a number of days', icon: Container },
  { id: 'replacement', title: 'Filter Replacement', sub: 'Next replacement date from an interval', icon: CalendarClock },
]

export default function Calculators() {
  const nav = useNavigate()
  return (
    <Page title="Calculators" back>
      <div className="card-shadow divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {CALCS.map(({ id, title, sub, icon: Icon }) => (
          <MenuRow key={id} icon={<Icon size={20} />} title={title} sub={sub} onClick={() => nav(`/calculators/${id}`)} />
        ))}
      </div>
      <Notice className="mt-4">Results are estimates. Each calculator shows its formula and assumptions so you can check them.</Notice>
    </Page>
  )
}

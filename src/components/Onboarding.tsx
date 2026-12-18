import { BookOpen, ClipboardList, Droplets, ShieldAlert, Wrench } from 'lucide-react'
import { useNavigate } from 'react-router'
import { setSettings } from '../lib/store'
import { Button } from './ui'

const FEATURES = [
  { icon: ClipboardList, title: 'Log water quality', text: 'Record pH, TDS, turbidity, temperature and observations from your own test equipment.' },
  { icon: Droplets, title: 'Plan filtration systems', text: 'Map each stage of your system and see it as a simple flow diagram.' },
  { icon: Wrench, title: 'Stay on top of maintenance', text: 'Set your own replacement intervals and keep a service history.' },
  { icon: BookOpen, title: 'Learn the basics', text: 'Plain-language guides, calculators and a glossary.' },
]

export default function Onboarding() {
  const nav = useNavigate()
  const finish = (to?: string) => {
    setSettings({ onboarded: true })
    if (to) nav(to)
  }
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label="Welcome">
      <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-5">
        <div className="hero -mx-5 mb-5 px-6 pt-10 pb-8 text-white">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Droplets size={30} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Water Purification</h1>
          <p className="mt-1 text-[15px] text-white/85">Your offline companion for water quality, filtration systems and maintenance.</p>
        </div>
        <ul className="space-y-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong dark:text-accent">
                <Icon size={20} />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-3 rounded-2xl border border-warn/30 bg-warn/10 p-4 text-sm">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-warn" />
          <p>
            <b>This app does not test water.</b> It stores the readings you take with your own equipment. Readings such as pH and TDS, and how water looks or smells,
            cannot show that water is safe to drink. Use a certified laboratory for that.
          </p>
        </div>
        <p className="mt-4 text-xs text-muted">Everything stays on this device. No account, no internet connection and no tracking.</p>
        <div className="mt-auto flex flex-col gap-2 pt-6 pb-6">
          <Button variant="primary" size="lg" onClick={() => finish('/sources/new')}>
            Add my first water source
          </Button>
          <Button variant="ghost" onClick={() => finish()}>
            Explore first
          </Button>
        </div>
      </div>
    </div>
  )
}

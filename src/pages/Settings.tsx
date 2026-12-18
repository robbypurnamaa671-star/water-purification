import { Info, ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button, Card, Label, Notice, Page, Section, Segmented, Select } from '../components/ui'
import { usingFallback } from '../lib/db'
import { DUE_DAYS } from '../lib/maintenance'
import { setSettings, useData, useSettings } from '../lib/store'
import type { Settings as S } from '../lib/types'

export default function Settings() {
  const s = useSettings()
  const d = useData()
  const nav = useNavigate()
  return (
    <Page title="Settings" back>
      <Section title="Appearance">
        <Card>
          <Label label="Theme" group>
            <Segmented<S['theme']>
              value={s.theme}
              onChange={(theme) => setSettings({ theme })}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </Label>
          <Label label="Temperature unit" group hint="Temperatures are stored in °C and converted for display.">
            <Segmented<S['tempUnit']>
              value={s.tempUnit}
              onChange={(tempUnit) => setSettings({ tempUnit })}
              options={[
                { value: 'C', label: 'Celsius (°C)' },
                { value: 'F', label: 'Fahrenheit (°F)' },
              ]}
            />
          </Label>
        </Card>
      </Section>
      <Section title="Maintenance">
        <Card>
          <Label label="Show as Upcoming when due within" hint={`Tasks due within ${DUE_DAYS} days always show as Due.`}>
            <Select
              value={String(s.upcomingDays)}
              onChange={(v) => setSettings({ upcomingDays: Number(v) })}
              options={[7, 14, 21, 30, 45, 60].map((n) => ({ value: String(n), label: `${n} days` }))}
            />
          </Label>
        </Card>
      </Section>
      <Section title="Data">
        <Card>
          <p className="text-sm">
            {d.sources.length} sources · {d.measurements.length} measurements · {d.systems.length} systems · {d.filters.length} components · {d.maintenance.length} maintenance records
          </p>
          <p className="mt-1 text-xs text-muted">Stored on this device in {usingFallback() ? 'browser storage (fallback)' : 'IndexedDB'}. Nothing is sent anywhere.</p>
          <Button className="mt-3 w-full" onClick={() => nav('/reports')}>
            Backup, restore & export
          </Button>
        </Card>
      </Section>
      <Section title="About">
        <Card>
          <p className="font-semibold">Water Purification 1.0</p>
          <p className="mt-1 text-sm text-muted">
            An offline companion for logging water quality, planning filtration systems, tracking maintenance and learning about water treatment. No account, no internet
            connection, no ads and no tracking.
          </p>
          <Button variant="ghost" className="mt-2 -ml-2" onClick={() => setSettings({ onboarded: false })}>
            Show welcome screen again
          </Button>
        </Card>
      </Section>
      <Notice tone="warn" className="mb-3" icon={<ShieldAlert size={18} />}>
        This app does not measure water quality and cannot determine whether water is safe to drink. All readings come from your own equipment. Educational content is general
        information and does not replace advice from your water provider, local health authority or a certified laboratory.
      </Notice>
      <Notice icon={<Info size={18} />}>
        Chemical disinfection doses are intentionally not provided. Always follow the product label or official public health guidance.
      </Notice>
    </Page>
  )
}

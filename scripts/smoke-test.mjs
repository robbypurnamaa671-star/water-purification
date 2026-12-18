// End-to-end smoke test in a phone-sized Chrome window.
// Usage: npm run build && npx vite preview --port 4173 &  node scripts/smoke-test.mjs [url] [screenshotDir]
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const URL = process.argv[2] ?? 'http://localhost:4173/'
const SHOTS = process.argv[3] ?? ''
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome'
const results = []
const errors = []
const ok = (name, cond, extra = '') => {
  results.push({ name, pass: !!cond })
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`)
}

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, acceptDownloads: true, locale: 'en-GB', colorScheme: 'light' })
const page = await ctx.newPage()
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(10000)
const external = []
ctx.on('request', (r) => !r.url().startsWith(new globalThis.URL(URL).origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && external.push(r.url()))
process.on('uncaughtException', async (e) => {
  console.error('ERROR', e.message)
  await page.screenshot({ path: '/tmp/smoke-fail.png' }).catch(() => {})
  console.error('URL', page.url())
  process.exit(2)
})

const shot = async (name, full = false) => {
  if (!SHOTS) return
  fs.mkdirSync(SHOTS, { recursive: true })
  // let toasts disappear so they do not cover the screen
  await page.locator('.pointer-events-auto.anim-pop').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(350)
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full })
}
const data = async () => {
  await page.waitForTimeout(250)
  return page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('water-purification')
        r.onsuccess = () => {
          const db = r.result
          const names = ['sources', 'measurements', 'systems', 'filters', 'maintenance']
          const tx = db.transaction(names)
          const out = {}
          let n = 0
          for (const s of names) {
            const g = tx.objectStore(s).getAll()
            g.onsuccess = () => {
              out[s] = g.result
              if (++n === names.length) {
                db.close()
                res(out)
              }
            }
          }
        }
      }),
  )
}
const go = async (hash) => {
  // Same-document hash changes: set location.hash so every visit triggers a route change.
  if (page.url().startsWith(URL)) await page.evaluate((h) => (location.hash = h), hash)
  else await page.goto(URL + '#' + hash)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(250)
}
const btn = (name) => page.getByRole('button', { name, exact: true }).first()
const text = (t) => page.getByText(t, { exact: false }).first()
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Label text may be followed by a validation message, so match the start of the name.
const field = (label) => page.getByLabel(new RegExp('^' + esc(label) + '(?![a-z])')).first()
const confirm = async (label) => {
  await page.getByRole('alertdialog').getByRole('button', { name: label, exact: true }).click()
  await page.waitForTimeout(300)
}
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return local(d)
}
const today = local(new Date())

// ---------- first run ----------
await go('/')
await page.evaluate(() => {
  localStorage.clear()
  indexedDB.deleteDatabase('water-purification')
})
await page.reload()
await page.waitForLoadState('networkidle')
ok('welcome screen on first run', await page.getByRole('dialog', { name: 'Welcome' }).isVisible())
ok('welcome states the app does not test water', await text('This app does not test water').isVisible())
await shot('01-welcome')
await btn('Add my first water source').click()
await page.waitForTimeout(250)
ok('goes to new source form', page.url().endsWith('#/sources/new'))

// ---------- sources ----------
await btn('Add source').click()
ok('source name required', await page.getByRole('alert').first().isVisible())
await field('Name').fill('Kitchen tap')
await page.getByRole('button', { name: /Tap water/ }).click()
await field('Location or description').fill('Ground floor kitchen')
await shot('02-source-form')
await btn('Add source').click()
let d = await data()
ok('source saved in IndexedDB', d.sources.length === 1 && d.sources[0].name === 'Kitchen tap' && d.sources[0].type === 'tap')
ok('opens source detail', /#\/sources\/[a-z0-9]+$/.test(page.url()))
const srcId = d.sources[0].id

await go('/sources/new')
await field('Name').fill('kitchen TAP')
await btn('Add source').click()
ok('duplicate source name rejected', await text('already have a source').isVisible())

// ---------- measurement: validation, create, edit, delete ----------
await go(`/quality/new?source=${srcId}`)
await btn('Save measurement').click()
ok('empty measurement rejected', await text('Enter at least one value').isVisible())
await field('pH').fill('15')
await btn('Save measurement').click()
ok('pH out of range rejected', await text('Must be between 0 and 14').isVisible())
await field('pH').fill('7,4')
await field('TDS').fill('180')
await field('Turbidity').fill('0.6')
await field('Temperature').fill('26.5')
await field('Appearance').selectOption('clear')
await field('Odor').selectOption('none')
await field('Notes').fill('Hanna TDS meter, calibrated')
await shot('03-add-measurement')
await btn('Save measurement').click()
d = await data()
const m1 = d.measurements[0]
ok('measurement saved with parsed numbers', d.measurements.length === 1 && m1.ph === 7.4 && m1.tds === 180 && m1.turbidity === 0.6 && m1.temperature === 26.5)
ok('detail shows reference wording, never a "safe" verdict', (await text('Within reference 6.5–8.5').isVisible()) && !(await page.getByText(/^safe$/i).count()) && (await text('cannot show whether this water is safe').isVisible()))
await shot('04-measurement-detail')
await page.getByRole('button', { name: 'Edit' }).first().click()
await field('TDS').fill('650')
await btn('Save changes').click()
d = await data()
ok('measurement edited', d.measurements[0].tds === 650 && d.measurements[0].id === m1.id)
ok('out-of-reference value flagged', await text('Outside reference').isVisible())
await page.getByRole('button', { name: 'Delete' }).first().click()
await confirm('Delete')
d = await data()
ok('measurement deleted', d.measurements.length === 0)
await btn('Undo').click()
d = await data()
ok('undo restores the record', d.measurements.length === 1 && d.measurements[0].tds === 650)

// sewage odor warning
await go(`/quality/new?source=${srcId}`)
await field('Odor').selectOption('sewage')
await btn('Save measurement').click()
await page.waitForURL(/#\/quality\/r\/[a-z0-9]+$/)
ok('sewage odor shows do-not-drink warning', await text('Do not drink this water').isVisible())
await page.getByRole('button', { name: 'Delete' }).first().click()
await confirm('Delete')

// ---------- restore a seeded backup (history for charts) ----------
const seed = (() => {
  const now = new Date().toISOString()
  const sources = [
    { id: 'srcro', name: 'Kitchen RO tap', type: 'tap', location: 'Under-sink RO outlet', notes: '', addedOn: daysAgo(150), createdAt: now, updatedAt: now },
    { id: 'srcwell', name: 'Backyard well', type: 'well', location: '18 m bore well', notes: 'Last lab test: March', addedOn: daysAgo(150), createdAt: now, updatedAt: now },
    { id: 'srcrain', name: 'Rain tank', type: 'rain', location: '2,000 L tank', notes: '', addedOn: daysAgo(60), createdAt: now, updatedAt: now },
  ]
  const measurements = []
  for (let i = 120; i >= 1; i -= 4) {
    const k = (120 - i) / 4
    measurements.push({ id: `w${i}`, sourceId: 'srcwell', takenAt: `${daysAgo(i)}T07:${String(10 + (k % 40)).padStart(2, '0')}`, ph: +(7.4 + Math.sin(k / 3) * 0.3).toFixed(2), tds: Math.round(410 + k * 3 + Math.sin(k) * 25), turbidity: +(0.6 + (k % 7) * 0.25).toFixed(2), temperature: +(22 + Math.sin(k / 5) * 2).toFixed(1), appearance: k % 9 === 0 ? 'slightly-cloudy' : 'clear', odor: 'none', observations: k % 9 === 0 ? 'Cloudy after heavy rain' : '', notes: '', createdAt: now, updatedAt: now })
    if (k % 2 === 0) measurements.push({ id: `r${i}`, sourceId: 'srcro', takenAt: `${daysAgo(i)}T19:30`, ph: +(6.9 + Math.cos(k) * 0.15).toFixed(2), tds: Math.round(14 + k * 0.4 + Math.cos(k) * 3), turbidity: 0.1, temperature: 24, appearance: 'clear', odor: 'none', observations: '', notes: '', createdAt: now, updatedAt: now })
  }
  return { app: 'water-purification', version: 1, exportedAt: now, data: { sources, measurements, systems: [], filters: [], maintenance: [] } }
})()
await go('/reports')
await page.getByTestId('restore-input').setInputFiles({ name: 'seed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(seed)) })
await page.waitForTimeout(300)
ok('restore asks for confirmation with counts', await text('3 sources, ').isVisible())
await confirm('Restore')
d = await data()
ok('backup restored', d.sources.length === 3 && d.measurements.length === seed.data.measurements.length)
ok('safety copy of previous data kept', await text('Before restoring a backup').isVisible())
await page.getByTestId('restore-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
ok('invalid backup rejected', await text('not a Water Purification backup').isVisible())
await page.waitForTimeout(2500)

// ---------- filtration system ----------
await go('/systems')
ok('systems empty state', await text('No systems yet').isVisible())
await btn('Plan a system').click()
await btn('Save system').click()
ok('system needs name and stages', (await text('Give the system a name').isVisible()) && (await text('Add at least one stage').isVisible()))
await btn('5-stage RO + UV').click()
await field('Water source (optional)').selectOption('srcro')
await field('Installation date').fill(daysAgo(200))
await page.getByRole('button', { name: 'Move stage 5 up' }).click()
ok('last stage cannot move down', await page.getByRole('button', { name: 'Move stage 5 down' }).isDisabled())
await shot('05-system-form')
await btn('Save system').click()
d = await data()
ok('system saved with 5 ordered stages', d.systems.length === 1 && d.systems[0].stages.map((s) => s.tech).join() === 'sediment,carbon,ro,uv,carbon' && d.systems[0].sourceId === 'srcro')
ok('system flow diagram shown', await page.getByRole('list', { name: 'System flow' }).isVisible())
ok('UV-not-last hint shown', await text('UV is normally the last treatment stage').isVisible())
ok('no-guarantee disclaimer shown', await text('No combination of stages guarantees safe drinking water').isVisible())
await page.getByRole('button', { name: 'Edit system' }).click()
await page.getByRole('button', { name: 'Move stage 5 up' }).click()
await btn('Save changes').click()
d = await data()
ok('system edited: stage order', d.systems[0].stages.map((s) => s.tech).join() === 'sediment,carbon,ro,carbon,uv')
ok('typical layout shows no ordering hints', !(await text('Things to consider').isVisible()))
await shot('06-system-detail', true)
const sysId = d.systems[0].id

// ---------- maintenance ----------
await page.getByRole('button', { name: 'Track' }).first().click()
await page.waitForTimeout(250)
ok('component form prefilled from stage', (await field('Name').inputValue()) === '5 µm sediment')
await field('Installed or last replaced').fill(daysAgo(170))
await field('Interval').fill('6')
await btn('Manufacturer instructions').click()
await shot('07-component-form')
await btn('Add component').click()
d = await data()
const f1 = d.filters[0]
ok('component saved with calculated due date', d.filters.length === 1 && f1.intervalN === 6 && f1.intervalUnit === 'months' && f1.stageId === d.systems[0].stages[0].id)
ok('status is Due or Upcoming near the end of the cycle', (await text('Upcoming').isVisible()) || (await text('Due').isVisible()))

for (const [name, ago, n, unit] of [
  ['Carbon block pre-filter', 200, 6, 'months'],
  ['RO membrane', 200, 24, 'months'],
  ['UV lamp', 300, 12, 'months'],
  ['Well sediment cartridge', 95, 3, 'months'],
]) {
  await go(`/maintenance/new?system=${sysId}`)
  await field('Name').fill(name)
  await field('Type').selectOption(name.includes('Carbon') ? 'carbon' : name.includes('RO') ? 'ro' : name.includes('UV') ? 'uv' : 'sediment')
  await field('Installed or last replaced').fill(daysAgo(ago))
  await field('Interval').fill(String(n))
  await page.getByRole('button', { name: unit, exact: true }).click()
  if (name === 'Well sediment cartridge') await field('System').selectOption('')
  await btn('Add component').click()
  await page.waitForURL(/#\/maintenance\/[a-z0-9]+$/)
}
d = await data()
ok('five components tracked', d.filters.length === 5)
await go('/maintenance')
ok('overdue component listed', await text('Overdue').isVisible())
await shot('08-maintenance')
const overdue = d.filters.find((f) => f.name === 'Carbon block pre-filter')
await go(`/maintenance/${overdue.id}`)
await btn('Mark maintenance as completed').click()
await page.waitForTimeout(250)
await shot('09-complete-sheet')
await page.getByRole('dialog').getByLabel('Notes (optional)').fill('Replaced with same model')
await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
d = await data()
const after = d.filters.find((f) => f.id === overdue.id)
const expectedDue = (() => {
  const t = new Date()
  const day = t.getDate()
  t.setDate(1)
  t.setMonth(t.getMonth() + 6)
  t.setDate(Math.min(day, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()))
  return local(t)
})()
ok('completing resets schedule from today + interval', after.dueOn === expectedDue && after.installedOn === today, `${after.dueOn} vs ${expectedDue}`)
ok('maintenance history recorded', d.maintenance.length === 1 && d.maintenance[0].kind === 'replacement' && d.maintenance[0].notes === 'Replaced with same model')
ok('status updated to Good', await text('Good').isVisible())
await go('/maintenance?tab=history')
ok('history tab lists the entry', await text('Replaced · Carbon block pre-filter').isVisible())

// ---------- quality screens with real data ----------
await go('/quality')
ok('records grouped by month', (await page.locator('section h2').count()) >= 3)
await shot('10-quality-records')
await go('/quality?tab=trends&source=srcwell&param=tds&period=90')
ok('trend chart rendered from saved data', (await page.locator('svg[role=img] circle').count()) >= 20)
await page.locator('svg[role=img]').click({ position: { x: 200, y: 80 } })
ok('chart tooltip on tap', await page.locator('div.pointer-events-none.absolute').first().isVisible())
await shot('11-trends')
await go('/quality?tab=compare&source=srcwell&cmp=30')
ok('compare periods shows both periods', (await text('This period').isVisible()) && (await text('Previous').isVisible()))
await shot('12-compare')

// ---------- dashboard ----------
await go('/')
ok('dashboard counts', (await page.getByText('Sources', { exact: true }).isVisible()) && (await page.locator('text=monitored').isVisible()))
ok('dashboard shows latest measurement', await text('Latest measurement').isVisible())
ok('dashboard tip of the day', await text('Tip of the day').isVisible())
await shot('13-dashboard')
await shot('13b-dashboard-full', true)

// ---------- knowledge ----------
await go('/library')
ok('library lists 10 methods', (await page.locator('main button').count()) === 10)
await go('/library/boiling')
ok('boiling page says it does not remove chemicals', await text('does not remove chemical contaminants or heavy metals').isVisible())
await shot('14-library-boiling', true)
await go('/library/chemical')
ok('chemical page gives no dose', await text('This app gives no chemical doses').isVisible())
await go('/safety')
ok('safety rules listed', await text('Five things to always remember').isVisible())
await shot('15-safety')
await go('/safety/lab')
ok('lab testing topic', await text('certified (accredited) laboratory').isVisible())
await go('/glossary')
await page.getByLabel('Search glossary').fill('recovery')
ok('glossary search', (await page.locator('dl dt').count()) >= 1 && (await page.locator('dl dt').first().textContent()) === 'Recovery rate')
await shot('16-glossary')

// ---------- calculators ----------
await go('/calculators/usage')
await field('Number of people').fill('4')
ok('usage: 4 people × (2 L + 1 L) = 12 L/day', await page.getByText('12 L', { exact: true }).first().isVisible())
ok('usage monthly = 360 L', await page.getByText('360 L', { exact: true }).isVisible())
await shot('17-calc-usage', true)
await go('/calculators/capacity')
await field('Rated capacity').fill('3800')
await field('Average daily use through this filter').fill('20')
await page.getByRole('tab', { name: 'I know the litres' }).click()
await field('Litres used').fill('1000')
ok('capacity: 2,800 L remaining, 140 days', (await page.getByText('2,800 L', { exact: true }).isVisible()) && (await page.getByText('140 days', { exact: true }).isVisible()))
await go('/calculators/ro')
await field('Recovery ratio').fill('25')
ok('RO: 75 GPD for 4 h at 25% → 47.3 L purified, 142 L waste', (await page.getByText('47.3 L', { exact: true }).isVisible()) && (await page.getByText('142 L', { exact: true }).isVisible()))
await shot('18-calc-ro', true)
await go('/calculators/storage')
await field('Daily water consumption').fill('20')
await field('Container size (optional)').fill('19')
ok('storage: 20 L × 3 d + 10% = 66 L, 4 containers', (await page.getByText('66 L', { exact: true }).isVisible()) && (await page.getByText('4', { exact: true }).isVisible()))
await go('/calculators/replacement')
ok('replacement estimator shows date', await text('Estimated replacement date').isVisible())
await field('Interval').fill('0')
ok('replacement interval validated', await page.getByRole('alert').isVisible())

// ---------- reports, exports ----------
await go('/reports')
ok('summary table filled', (await page.locator('table tbody tr').count()) === 4)
await shot('19-reports', true)
let dl = page.waitForEvent('download')
await page.getByRole('button', { name: /^Measurements/ }).click()
let file = await dl
let csv = fs.readFileSync(await file.path(), 'utf8')
ok('measurements CSV exported', csv.startsWith('\uFEFFDate,Time,Source') && csv.trim().split('\r\n').length === d.measurements.length + 1, file.suggestedFilename())
dl = page.waitForEvent('download')
await page.getByRole('button', { name: /^Maintenance history/ }).click()
csv = fs.readFileSync(await (await dl).path(), 'utf8')
ok('maintenance CSV exported', csv.includes('Carbon block pre-filter') && csv.includes('Replaced'))
dl = page.waitForEvent('download')
await btn('Back up (JSON)').click()
file = await dl
const backup = JSON.parse(fs.readFileSync(await file.path(), 'utf8'))
ok('JSON backup contains everything', backup.app === 'water-purification' && backup.data.filters.length === 5 && backup.data.systems.length === 1 && backup.data.measurements.length === d.measurements.length)

// ---------- settings ----------
await go('/settings')
await page.getByRole('tab', { name: 'Fahrenheit (°F)' }).click()
await go(`/quality/r/${d.measurements.find((m) => m.temperature === 24).id}`)
ok('temperature shown in °F', await text('75.2 °F').isVisible())
await go('/settings')
await page.getByRole('tab', { name: 'Celsius (°C)' }).click()
await page.getByRole('tab', { name: 'Dark' }).click()
await shot('20-settings-dark')
await go('/')
await shot('21-dashboard-dark')
await go('/systems/' + sysId)
await shot('22-system-dark')
await go('/quality?tab=trends&source=srcro&param=tds&period=0')
await shot('23-trends-dark')
await go('/settings')
await page.getByRole('tab', { name: 'Light' }).click()

// ---------- persistence ----------
const before = await data()
await page.reload()
await page.waitForLoadState('networkidle')
const afterReload = await data()
ok('data persists after reload', JSON.stringify(before) === JSON.stringify(afterReload))
ok('welcome not shown again', !(await page.getByRole('dialog', { name: 'Welcome' }).isVisible()))
const ctx2 = await browser.newContext({ storageState: await ctx.storageState({ indexedDB: true }), viewport: { width: 393, height: 851 } })
const p2 = await ctx2.newPage()
await p2.goto(URL + '#/maintenance')
await p2.waitForLoadState('networkidle')
await p2.waitForTimeout(400)
ok('data available in a new browser session (restart)', await p2.getByText('RO membrane').first().isVisible())
await ctx2.close()

// ---------- source delete cascade ----------
await go('/sources/srcrain/edit')
await field('Name').fill('Rain tank (old)')
await btn('Save changes').click()
await page.getByRole('button', { name: 'Delete source' }).click()
await confirm('Delete')
d = await data()
ok('source deleted', d.sources.length === 2 && !d.sources.some((s) => s.id === 'srcrain'))

// ---------- responsive layouts ----------
for (const w of [320, 412, 768]) {
  await page.setViewportSize({ width: w, height: 800 })
  let overflow = false
  for (const h of ['/', '/quality', '/systems/' + sysId, '/maintenance', '/calculators/ro', '/reports']) {
    await go(h)
    overflow ||= await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  }
  ok(`no horizontal overflow at ${w}px`, !overflow)
  if (w === 768) {
    await go('/systems/' + sysId)
    await shot('24-tablet-system')
  }
}
await page.setViewportSize({ width: 393, height: 851 })

// ---------- clear all ----------
await go('/reports')
await btn('Clear all data').click()
await confirm('Continue')
await confirm('Delete everything')
d = await data()
ok('all data cleared', Object.values(d).every((a) => a.length === 0))
await go('/')
ok('dashboard empty state', await text('No measurements yet').isVisible())
await shot('25-empty-home')

// ---------- offline ----------
const errCount = errors.length
await ctx.setOffline(true)
await go('/library/uv')
ok('works with the network off', await text('UV light inactivates').isVisible())
await go('/calculators/storage')
ok('calculators work offline', await text('Daily water consumption').isVisible())
await ctx.setOffline(false)
// While offline the browser itself retries the tab icon; that is not an app error.
errors.splice(errCount, errors.length - errCount, ...errors.slice(errCount).filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED')))
ok('no request ever left the app', external.length === 0, external.slice(0, 3).join(' '))

ok('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '))
await browser.close()
const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)

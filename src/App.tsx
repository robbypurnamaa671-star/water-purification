import { App as CapApp } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { Droplets, Filter, House, LayoutGrid, Wrench } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import CompleteSheetHost from './components/CompleteSheet'
import Onboarding from './components/Onboarding'
import { ConfirmHost, Toasts } from './components/ui'
import { popBackHandler } from './lib/back'
import { startupDropped, useSettings, useStorageError } from './lib/store'
import { toast } from './lib/toast'
import { cx } from './lib/util'
import Home from './pages/Home'
import Quality from './pages/Quality'
import MeasurementForm from './pages/MeasurementForm'
import MeasurementDetail from './pages/MeasurementDetail'
import Systems from './pages/Systems'
import Maintenance from './pages/Maintenance'
import More from './pages/More'


// Lazy screens. All chunks are fetched once the app is idle, so every screen also opens
// instantly and works with no connection when the app runs in a normal browser.
const loaders = {
  SystemForm: () => import('./pages/SystemForm'),
  SystemDetail: () => import('./pages/SystemDetail'),
  FilterForm: () => import('./pages/FilterForm'),
  FilterDetail: () => import('./pages/FilterDetail'),
  Sources: () => import('./pages/Sources'),
  SourceForm: () => import('./pages/SourceForm'),
  SourceDetail: () => import('./pages/SourceDetail'),
  Library: () => import('./pages/Library'),
  MethodPage: () => import('./pages/MethodPage'),
  Safety: () => import('./pages/Safety'),
  SafetyTopicPage: () => import('./pages/SafetyTopic'),
  Calculators: () => import('./pages/Calculators'),
  Calculator: () => import('./pages/Calculator'),
  Glossary: () => import('./pages/Glossary'),
  Reports: () => import('./pages/Reports'),
  Settings: () => import('./pages/Settings'),
}
const SystemForm = lazy(loaders.SystemForm)
const SystemDetail = lazy(loaders.SystemDetail)
const FilterForm = lazy(loaders.FilterForm)
const FilterDetail = lazy(loaders.FilterDetail)
const Sources = lazy(loaders.Sources)
const SourceForm = lazy(loaders.SourceForm)
const SourceDetail = lazy(loaders.SourceDetail)
const Library = lazy(loaders.Library)
const MethodPage = lazy(loaders.MethodPage)
const Safety = lazy(loaders.Safety)
const SafetyTopicPage = lazy(loaders.SafetyTopicPage)
const Calculators = lazy(loaders.Calculators)
const Calculator = lazy(loaders.Calculator)
const Glossary = lazy(loaders.Glossary)
const Reports = lazy(loaders.Reports)
const Settings = lazy(loaders.Settings)

function usePreloadScreens() {
  useEffect(() => {
    const run = () => Object.values(loaders).forEach((l) => l().catch(() => {}))
    const t = setTimeout(run, 1200)
    return () => clearTimeout(t)
  }, [])
}

const TABS = [
  { to: '/', label: 'Home', icon: House, match: (p: string) => p === '/' },
  { to: '/quality', label: 'Water Quality', icon: Droplets, match: (p: string) => p.startsWith('/quality') },
  { to: '/systems', label: 'Filtration', icon: Filter, match: (p: string) => p.startsWith('/systems') },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench, match: (p: string) => p.startsWith('/maintenance') },
  {
    to: '/more',
    label: 'More',
    icon: LayoutGrid,
    match: (p: string) => ['/more', '/sources', '/library', '/safety', '/calculators', '/glossary', '/reports', '/settings'].some((r) => p.startsWith(r)),
  },
]
const ROOTS = new Set(TABS.map((t) => t.to))

function useTheme() {
  const { theme } = useSettings()
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#07131c' : '#f3f8fb')
      if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

function useAndroidBack() {
  const nav = useNavigate()
  const loc = useLocation()
  const path = useRef(loc.pathname)
  useEffect(() => {
    path.current = loc.pathname
  }, [loc.pathname])
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (popBackHandler()) return
      const p = path.current
      if (p === '/') CapApp.exitApp()
      else if (ROOTS.has(p) || !canGoBack) nav('/', { replace: true })
      else nav(-1)
    })
    return () => {
      sub.then((s) => s.remove())
    }
  }, [nav])
}

function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur" aria-label="Main navigation">
      <div className="mx-auto flex max-w-3xl">
        {TABS.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname)
          return (
            <Link
              key={to}
              to={to}
              replace={ROOTS.has(pathname)}
              aria-current={active ? 'page' : undefined}
              className={cx('flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium', active ? 'text-accent-strong dark:text-accent' : 'text-muted')}
            >
              <span className={cx('flex h-7 w-14 items-center justify-center rounded-full transition', active && 'bg-accent-soft')}>
                <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              </span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

function Shell() {
  useTheme()
  useAndroidBack()
  usePreloadScreens()
  const settings = useSettings()
  const storageError = useStorageError()
  const loc = useLocation()
  useEffect(() => {
    if (startupDropped > 0) toast(`${startupDropped} damaged record(s) could not be loaded and were skipped.`, 'error')
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return (
    <div className="px-safe min-h-full">
      {storageError && (
        <div className="pt-safe fixed inset-x-0 top-0 z-40 bg-danger px-4 py-2 text-center text-sm text-white">
          Saving to device storage failed. Free up space and export a backup from Reports.
        </div>
      )}
      <Suspense fallback={<div className="p-8 text-center text-muted">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quality" element={<Quality />} />
          <Route path="/quality/new" element={<MeasurementForm />} />
          <Route path="/quality/r/:id" element={<MeasurementDetail />} />
          <Route path="/quality/r/:id/edit" element={<MeasurementForm />} />
          <Route path="/systems" element={<Systems />} />
          <Route path="/systems/new" element={<SystemForm />} />
          <Route path="/systems/:id" element={<SystemDetail />} />
          <Route path="/systems/:id/edit" element={<SystemForm />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/maintenance/new" element={<FilterForm />} />
          <Route path="/maintenance/:id" element={<FilterDetail />} />
          <Route path="/maintenance/:id/edit" element={<FilterForm />} />
          <Route path="/more" element={<More />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/sources/new" element={<SourceForm />} />
          <Route path="/sources/:id" element={<SourceDetail />} />
          <Route path="/sources/:id/edit" element={<SourceForm />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<MethodPage />} />
          <Route path="/safety" element={<Safety />} />
          <Route path="/safety/:id" element={<SafetyTopicPage />} />
          <Route path="/calculators" element={<Calculators />} />
          <Route path="/calculators/:id" element={<Calculator />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <BottomNav />
      <CompleteSheetHost />
      <ConfirmHost />
      <Toasts />
      {!settings.onboarded && <Onboarding />}
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}

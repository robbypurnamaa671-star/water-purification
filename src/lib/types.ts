// Data model. Every record has a unique string id and ISO timestamps.
// Calendar dates are local 'YYYY-MM-DD'; measurement times are local 'YYYY-MM-DDTHH:mm'.

export type SourceType = 'tap' | 'well' | 'rain' | 'river' | 'ground' | 'stored' | 'bottled' | 'other'

export interface WaterSource {
  id: string
  name: string
  type: SourceType
  location: string
  notes: string
  addedOn: string // YYYY-MM-DD
  createdAt: string
  updatedAt: string
}

export type Appearance = '' | 'clear' | 'slightly-cloudy' | 'cloudy' | 'colored' | 'particles' | 'foamy'
export type Odor = '' | 'none' | 'chlorine' | 'earthy' | 'rotten-egg' | 'chemical' | 'metallic' | 'sewage' | 'other'

export interface Measurement {
  id: string
  sourceId: string
  takenAt: string // YYYY-MM-DDTHH:mm, local time
  ph: number | null
  tds: number | null // mg/L (ppm)
  turbidity: number | null // NTU
  temperature: number | null // always stored in °C
  appearance: Appearance
  odor: Odor
  observations: string
  notes: string
  createdAt: string
  updatedAt: string
}

export type TechId =
  | 'sediment'
  | 'carbon'
  | 'ro'
  | 'uf'
  | 'uv'
  | 'boiling'
  | 'distillation'
  | 'chemical'
  | 'ceramic'
  | 'softener'
  | 'remineralization'
  | 'storage'
  | 'other'

export interface Stage {
  id: string
  tech: TechId
  label: string // e.g. "5 micron PP sediment"; empty = tech name
  notes: string
}

export interface FilterSystem {
  id: string
  name: string
  sourceId: string // '' = not linked
  description: string
  notes: string
  installedOn: string // '' = not recorded
  active: boolean
  stages: Stage[]
  createdAt: string
  updatedAt: string
}

export interface FilterItem {
  id: string
  name: string
  tech: TechId
  systemId: string // '' = standalone
  stageId: string // '' = not linked to a stage
  installedOn: string // YYYY-MM-DD
  intervalN: number // custom maintenance interval, e.g. 6…
  intervalUnit: IntervalUnit // …months
  dueOn: string // current expected replacement / service date
  basis: string // where the interval came from (manufacturer, usage, local conditions…)
  notes: string
  createdAt: string
  updatedAt: string
}

export type IntervalUnit = 'days' | 'weeks' | 'months'

export type MaintenanceKind = 'replacement' | 'cleaning' | 'inspection' | 'sanitizing' | 'other'

export interface MaintenanceRecord {
  id: string
  filterId: string
  date: string // YYYY-MM-DD
  kind: MaintenanceKind
  notes: string
  /** Due date that the completion set for the next cycle ('' when the schedule was not changed). */
  nextDueOn: string
  createdAt: string
}

export interface AppData {
  sources: WaterSource[]
  measurements: Measurement[]
  systems: FilterSystem[]
  filters: FilterItem[]
  maintenance: MaintenanceRecord[]
}

export type Collection = keyof AppData
export const COLLECTIONS: Collection[] = ['sources', 'measurements', 'systems', 'filters', 'maintenance']

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  tempUnit: 'C' | 'F'
  /** Days before the due date at which a task counts as Upcoming. */
  upcomingDays: number
  onboarded: boolean
}

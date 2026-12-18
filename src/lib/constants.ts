import type { Appearance, MaintenanceKind, Odor, SourceType, TechId } from './types'

export const SOURCE_TYPES: { value: SourceType; label: string; emoji: string }[] = [
  { value: 'tap', label: 'Tap water', emoji: '🚰' },
  { value: 'well', label: 'Well water', emoji: '🪣' },
  { value: 'rain', label: 'Rainwater', emoji: '🌧️' },
  { value: 'river', label: 'River / stream', emoji: '🏞️' },
  { value: 'ground', label: 'Groundwater / spring', emoji: '⛰️' },
  { value: 'stored', label: 'Stored water', emoji: '🛢️' },
  { value: 'bottled', label: 'Bottled / refill', emoji: '🧴' },
  { value: 'other', label: 'Other', emoji: '💧' },
]
export const sourceType = (t: SourceType) => SOURCE_TYPES.find((s) => s.value === t) ?? SOURCE_TYPES[SOURCE_TYPES.length - 1]

export const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: '', label: 'Not recorded' },
  { value: 'clear', label: 'Clear' },
  { value: 'slightly-cloudy', label: 'Slightly cloudy' },
  { value: 'cloudy', label: 'Cloudy / murky' },
  { value: 'colored', label: 'Colored (yellow, brown…)' },
  { value: 'particles', label: 'Visible particles' },
  { value: 'foamy', label: 'Foamy / oily film' },
]

export const ODORS: { value: Odor; label: string }[] = [
  { value: '', label: 'Not recorded' },
  { value: 'none', label: 'No noticeable odor' },
  { value: 'chlorine', label: 'Chlorine / bleach' },
  { value: 'earthy', label: 'Earthy / musty' },
  { value: 'rotten-egg', label: 'Rotten egg (sulfur)' },
  { value: 'metallic', label: 'Metallic' },
  { value: 'chemical', label: 'Chemical / fuel' },
  { value: 'sewage', label: 'Sewage' },
  { value: 'other', label: 'Other' },
]
export const appearanceLabel = (a: Appearance) => APPEARANCES.find((x) => x.value === a)?.label ?? ''
export const odorLabel = (o: Odor) => ODORS.find((x) => x.value === o)?.label ?? ''

export const TECHS: { value: TechId; label: string; short: string; color: string; library?: string }[] = [
  { value: 'sediment', label: 'Sediment filter', short: 'Sediment', color: '#a16207', library: 'sediment' },
  { value: 'carbon', label: 'Activated carbon', short: 'Carbon', color: '#334155', library: 'carbon' },
  { value: 'ro', label: 'Reverse osmosis membrane', short: 'RO', color: '#0b5394', library: 'ro' },
  { value: 'uf', label: 'Ultrafiltration membrane', short: 'UF', color: '#0e7490', library: 'uf' },
  { value: 'uv', label: 'UV purification', short: 'UV', color: '#7c3aed', library: 'uv' },
  { value: 'ceramic', label: 'Ceramic filter', short: 'Ceramic', color: '#b45309', library: 'ceramic' },
  { value: 'boiling', label: 'Boiling', short: 'Boiling', color: '#dc2626', library: 'boiling' },
  { value: 'distillation', label: 'Distillation', short: 'Distiller', color: '#be185d', library: 'distillation' },
  { value: 'chemical', label: 'Chemical disinfection', short: 'Disinfection', color: '#15803d', library: 'chemical' },
  { value: 'softener', label: 'Water softener (ion exchange)', short: 'Softener', color: '#4f46e5' },
  { value: 'remineralization', label: 'Remineralization cartridge', short: 'Mineral', color: '#0f766e' },
  { value: 'storage', label: 'Storage tank', short: 'Tank', color: '#475569' },
  { value: 'other', label: 'Other component', short: 'Other', color: '#64748b' },
]
export const tech = (t: TechId) => TECHS.find((x) => x.value === t) ?? TECHS[TECHS.length - 1]

export const MAINT_KINDS: { value: MaintenanceKind; label: string }[] = [
  { value: 'replacement', label: 'Replaced' },
  { value: 'cleaning', label: 'Cleaned' },
  { value: 'sanitizing', label: 'Sanitized' },
  { value: 'inspection', label: 'Inspected' },
  { value: 'other', label: 'Other service' },
]
export const maintKind = (k: MaintenanceKind) => MAINT_KINDS.find((x) => x.value === k)?.label ?? 'Service'

/** Accepted input ranges for measurements (physical limits of common meters, not quality limits). */
export const LIMITS = {
  ph: { min: 0, max: 14, dec: 2, unit: '' },
  tds: { min: 0, max: 100000, dec: 0, unit: 'mg/L' },
  turbidity: { min: 0, max: 4000, dec: 2, unit: 'NTU' },
  temperature: { min: -5, max: 100, dec: 1, unit: '°C' },
} as const

export const TEXT_MAX = { name: 80, short: 160, long: 2000 }

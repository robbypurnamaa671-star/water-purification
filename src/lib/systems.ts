// General notes about a planned system's stage order. These are educational hints about
// common practice, never a verdict that a system makes water safe.
import type { FilterSystem, SourceType, TechId } from './types'

export interface Hint {
  tone: 'info' | 'warn'
  text: string
}

const MICROBIAL: TechId[] = ['uv', 'uf', 'ceramic', 'boiling', 'distillation', 'chemical']
const PARTICLE_SENSITIVE: TechId[] = ['ro', 'uf', 'uv']
const UNTREATED: SourceType[] = ['well', 'rain', 'river', 'ground']

export function systemHints(s: FilterSystem, sourceType?: SourceType): Hint[] {
  const t = s.stages.map((x) => x.tech)
  const out: Hint[] = []
  if (!t.length) return out
  const idx = (id: TechId) => t.indexOf(id)
  const firstSensitive = t.findIndex((x) => PARTICLE_SENSITIVE.includes(x))
  if (firstSensitive !== -1 && !t.slice(0, firstSensitive).includes('sediment')) {
    out.push({ tone: 'info', text: 'Membranes and UV units are usually protected by a sediment pre-filter placed before them. Without one they can clog, or particles can shield germs from UV light.' })
  }
  if (idx('ro') !== -1 && !t.slice(0, idx('ro')).includes('carbon')) {
    out.push({ tone: 'info', text: 'Many RO membranes are damaged by chlorine, so a carbon pre-filter is commonly placed before them. Check the requirements of your membrane.' })
  }
  if (idx('uv') !== -1 && t.slice(idx('uv') + 1).some((x) => x !== 'storage' && x !== 'other' && x !== 'remineralization' && !MICROBIAL.includes(x))) {
    out.push({ tone: 'info', text: 'UV is normally the last treatment stage. Filters after it can harbor bacteria that the UV light no longer reaches.' })
  }
  if (idx('storage') !== -1 && idx('uv') !== -1 && idx('storage') > idx('uv')) {
    out.push({ tone: 'info', text: 'Water stored after UV has no residual disinfectant. Keep the tank clean and sanitize it as the manufacturer advises.' })
  }
  if (!t.some((x) => MICROBIAL.includes(x))) {
    out.push({
      tone: sourceType && UNTREATED.includes(sourceType) ? 'warn' : 'info',
      text: sourceType && UNTREATED.includes(sourceType)
        ? 'None of these stages is mainly designed to address germs, and this source is often untreated. Consider a disinfection step or a filter certified for microbial reduction, and have the water tested.'
        : 'None of these stages is mainly designed to address germs. That can be fine for treated municipal water, but not for untreated sources.',
    })
  }
  if (t.includes('ro') && !t.some((x) => ['uv', 'uf', 'chemical', 'boiling', 'distillation'].includes(x))) {
    out.push({ tone: 'info', text: 'RO reduces many microbes, but it is not relied on alone as a disinfection barrier. Some systems add UV after the membrane.' })
  }
  return out
}

export const SYSTEM_DISCLAIMER = 'No combination of stages guarantees safe drinking water. Results depend on the equipment and its certification, your water source and its contaminants, correct installation, and maintenance.'

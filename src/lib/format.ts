import { cToF } from './num'
import { fmtNum } from './num'
import { PARAM_INFO, type Param } from './quality'
import type { Measurement, Settings } from './types'

export function tempUnitLabel(u: Settings['tempUnit']) {
  return u === 'F' ? '°F' : '°C'
}

/** Display value of a parameter, converting temperature to the chosen unit. */
export function paramValue(m: Measurement, p: Param, u: Settings['tempUnit']): number | null {
  const v = m[p]
  if (v === null) return null
  return p === 'temperature' && u === 'F' ? cToF(v) : v
}

export function paramUnit(p: Param, u: Settings['tempUnit']) {
  return p === 'temperature' ? tempUnitLabel(u) : PARAM_INFO[p].unit
}

export function fmtParam(m: Measurement, p: Param, u: Settings['tempUnit']) {
  const v = paramValue(m, p, u)
  if (v === null) return '—'
  const unit = paramUnit(p, u)
  return `${fmtNum(v, PARAM_INFO[p].dec)}${unit ? ' ' + unit : ''}`
}

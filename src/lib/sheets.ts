// Small global "open this sheet" bus for sheets that can be opened from several screens.
import { useSyncExternalStore } from 'react'

export interface CompleteSheet {
  filterId: string
  key: number
}

let complete: CompleteSheet | null = null
let n = 0
const ls = new Set<() => void>()
const emit = () => ls.forEach((l) => l())

export function openComplete(filterId: string) {
  complete = { filterId, key: ++n }
  emit()
}
export function closeComplete() {
  complete = null
  emit()
}
export function useCompleteSheet() {
  return useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => complete,
  )
}

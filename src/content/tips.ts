// Tip of the day: rotates by day of the year.
export const TIPS: string[] = [
  'TDS shows how much is dissolved in water, not what is dissolved. A low reading does not rule out lead, nitrate or germs.',
  'Boiling kills germs but does not remove chemicals or heavy metals.',
  'Clear water can still contain harmful bacteria. Appearance is not a safety test.',
  'Change pre-filters on time: an overdue sediment filter shortens the life of everything after it.',
  'UV works best on clear water. Particles can shade germs from the light.',
  'Calibrate your pH meter regularly with buffer solutions, as the meter\'s manual describes.',
  'Measure TDS before and after an RO membrane. A rising product reading can mean the membrane is wearing out.',
  'Store treated water in clean, covered, food-grade containers away from sunlight.',
  'Private well? Test for bacteria and nitrate at least once a year, or as local guidance recommends.',
  'After flooding near a well, do not drink the water until it has been tested.',
  'Carbon filters remove chlorine, so water after them has no protection against regrowth. Do not let it stand for days.',
  'RO systems send part of the water to the drain. Check your system\'s recovery rate to understand the real water use.',
  'Rated RO output (GPD) is measured under test conditions. Cold water and low pressure reduce real output.',
  'Use the replacement schedule from your filter\'s manufacturer, then adjust it for your water and usage.',
  'Write down what you see and smell along with numbers. A new odor is often the first sign of a change.',
  'Never mix different disinfectant products. Follow each product\'s label exactly.',
  'Before buying a treatment system, test your water so you treat the real problem.',
  'Measure temperature too: it affects meter readings, RO output and how fast germs grow in stored water.',
  'Look for independent certification for the exact contaminant a filter claims to reduce.',
  'Replace UV lamps on schedule even if they still glow. Their germicidal output fades first.',
]

export function tipOfDay(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0)
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000)
  return TIPS[day % TIPS.length]
}

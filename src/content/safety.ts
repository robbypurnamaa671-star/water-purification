// Water safety guide. General education only; it never declares water safe.

export type Block = { p: string } | { list: string[] } | { warn: string } | { tip: string }

export interface SafetyTopic {
  id: string
  title: string
  summary: string
  blocks: Block[]
}

export const SAFETY_RULES = [
  'You cannot tell that water is safe to drink from how it looks, smells or tastes.',
  'pH, TDS and turbidity readings alone cannot show that water is safe to drink.',
  'TDS meters measure the total amount of dissolved substances. They do not identify which substances are present.',
  'Boiling kills germs but does not remove chemicals or heavy metals.',
  'To know whether water is safe to drink, use a certified laboratory test.',
]

export const SAFETY: SafetyTopic[] = [
  {
    id: 'basics',
    title: 'Basic drinking water safety',
    summary: 'What you can and cannot learn from home measurements.',
    blocks: [
      { p: 'Drinking water problems fall into three groups: germs (bacteria, viruses, parasites), chemicals (natural or man-made) and physical issues (particles, color, taste). Different problems need different tests and different treatment.' },
      { warn: 'Never decide that water is safe to drink only because it looks clear, smells normal, or has a "good" pH or TDS reading. Many of the most harmful contaminants have no color, taste or smell.' },
      { list: [
        'Home meters (pH, TDS, turbidity, temperature) are useful for spotting changes over time and for checking that equipment works as expected.',
        'They cannot detect bacteria, viruses, lead, arsenic, nitrate, pesticides or most other harmful substances.',
        'If your water comes from a public supply, your water provider publishes test results. Ask for them.',
        'Private wells, springs, rainwater and surface water are your own responsibility to test.',
      ] },
      { tip: 'Record measurements regularly. A sudden change in TDS, turbidity, color or odor is a signal to investigate, even if the numbers look "normal".' },
    ],
  },
  {
    id: 'contaminants',
    title: 'Common water contaminants',
    summary: 'An overview of what may be in water and where it comes from.',
    blocks: [
      { list: [
        'Microorganisms: from sewage, animal waste, floods and damaged wells or pipes.',
        'Nitrate: from fertilizers, septic systems and manure. Especially risky for infants.',
        'Heavy metals: lead from old pipes and fittings; arsenic and manganese naturally present in some groundwater.',
        'Fluoride: naturally high in some regions; added at controlled levels in some public supplies.',
        'Organic chemicals: fuels, solvents, pesticides and industrial chemicals, including PFAS.',
        'Disinfection by-products: formed when chlorine reacts with natural organic matter.',
        'Sediment, iron and hardness: mostly cause stains, scale, taste and equipment problems.',
      ] },
      { p: 'Which of these matter for you depends on your source and location. Local health or environmental agencies can tell you about common problems in your area.' },
    ],
  },
  {
    id: 'biological',
    title: 'Biological contamination',
    summary: 'Germs from human or animal waste are the most common cause of waterborne illness.',
    blocks: [
      { p: 'Bacteria (such as E. coli), viruses (such as norovirus and hepatitis A) and parasites (such as Giardia and Cryptosporidium) can cause diarrhea, vomiting and more serious illness. Children, older people, pregnant people and anyone with a weakened immune system are most at risk.' },
      { list: [
        'Signs of possible risk: flooding, nearby septic systems or livestock, a damaged well cap, heavy rain making water cloudy, or a sewage smell.',
        'The standard home-independent check is a laboratory test for total coliform and E. coli bacteria.',
        'Treatment options include boiling, UV, certified UF or ceramic filters and chemical disinfection, each with limitations described in the Knowledge Library.',
      ] },
      { warn: 'If there is a sewage odor, flooding of the source, or illness in the household linked to water, stop drinking it. Use bottled or properly boiled water and arrange a laboratory test.' },
    ],
  },
  {
    id: 'chemical',
    title: 'Chemical contamination',
    summary: 'Chemicals are usually invisible and need specific laboratory tests.',
    blocks: [
      { p: 'Chemical contaminants may come from agriculture, industry, fuel storage, landfills, household plumbing or the natural rock around a well. Many cause harm over years of exposure rather than immediately.' },
      { list: [
        'Fuel, solvent or "chemical" odors can indicate a spill or leak.',
        'Nitrate is common near farmland and septic systems.',
        'Pesticides and PFAS are not detected by any home meter.',
      ] },
      { warn: 'Boiling does not remove chemicals. Do not drink water you suspect of chemical or fuel contamination, even after boiling. Contact your local health or environmental authority.' },
      { p: 'Treatment depends on the specific chemical. Activated carbon, RO and distillation each reduce different chemicals; check that a product is independently certified for the contaminant identified by your lab test.' },
    ],
  },
  {
    id: 'metals',
    title: 'Heavy metals',
    summary: 'Lead, arsenic and other metals can harm health at levels you cannot see or taste.',
    blocks: [
      { list: [
        'Lead usually comes from old service lines, solder or brass fittings. There is no known safe level of lead exposure, especially for children.',
        'Arsenic occurs naturally in some groundwater and is linked to long-term health effects.',
        'Other metals of concern include manganese, cadmium, chromium, copper and mercury, depending on location.',
      ] },
      { warn: 'A TDS meter cannot tell you whether lead or arsenic is present. Low TDS does not mean low lead or arsenic.' },
      { tip: 'For lead from household plumbing, letting the tap run after water has stood for hours and using only cold water for drinking and cooking can reduce exposure while you arrange testing and a lasting fix.' },
      { p: 'RO, distillation and some certified filters reduce specific metals. Choose a product certified for the metal found in your test.' },
    ],
  },
  {
    id: 'sediment',
    title: 'Sediment and suspended particles',
    summary: 'Cloudiness is a nuisance and also makes disinfection less effective.',
    blocks: [
      { p: 'Sand, silt, clay, rust and organic matter make water cloudy (turbid). Turbidity is measured in NTU.' },
      { list: [
        'Particles can shelter germs from chlorine and UV light, which is why disinfection works best on clear water (ideally under 1 NTU).',
        'Sudden cloudiness after rain can mean surface water is entering a well or spring.',
        'Sediment filters, settling and coagulation reduce particles.',
      ] },
      { warn: 'Clear water is not necessarily safe water. Removing particles does not remove germs or dissolved chemicals.' },
    ],
  },
  {
    id: 'microbial',
    title: 'Microbial risks in systems and storage',
    summary: 'Filters, tanks and dispensers can grow bacteria if neglected.',
    blocks: [
      { list: [
        'Carbon filters remove chlorine, which also removes protection against regrowth after the filter.',
        'Overdue cartridges, warm temperatures and water that stands for days encourage bacterial growth.',
        'RO storage tanks, dispensers and refill bottles need regular sanitizing.',
      ] },
      { tip: 'Keep maintenance on schedule in the Maintenance section, and log sanitizing as a maintenance action.' },
    ],
  },
  {
    id: 'storage',
    title: 'Safe water storage',
    summary: 'Treated water can be recontaminated by dirty containers and hands.',
    blocks: [
      { list: [
        'Use clean, food-grade containers with tight lids, ideally with a tap or narrow opening so hands and cups do not go inside.',
        'Clean and rinse containers before refilling. Follow official guidance or the product label if you use a disinfectant to clean them.',
        'Store away from sunlight, heat, fuel and chemicals.',
        'Label containers with the date filled and rotate stored water regularly.',
      ] },
      { tip: 'Use the Water Storage Calculator to estimate how much water your household needs for a given number of days.' },
    ],
  },
  {
    id: 'maintenance',
    title: 'Filter maintenance',
    summary: 'An overdue filter can be worse than no filter.',
    blocks: [
      { list: [
        'Follow the manufacturer replacement interval and capacity (litres or gallons) for each component.',
        'Shorten the interval when water is dirty, use is high or performance drops.',
        'Sanitize housings and tanks when changing cartridges, as the manufacturer describes.',
        'Record each change so you know the real history of your system.',
      ] },
      { warn: 'There is no single replacement interval that suits every filter. Use the manufacturer\'s guidance and your own water conditions.' },
    ],
  },
  {
    id: 'lab',
    title: 'When laboratory testing is necessary',
    summary: 'The only reliable way to know what is in your water.',
    blocks: [
      { p: 'A certified (accredited) laboratory can test for bacteria, metals, nitrate and chemicals that home meters cannot detect. Your local health department can usually recommend one and tell you which tests suit your area.' },
      { list: [
        'You use a private well, spring, rainwater or surface water for drinking (test at least yearly for bacteria and nitrate, or as local guidance advises).',
        'A baby, pregnant person or someone with a weakened immune system drinks the water.',
        'Taste, odor, color or cloudiness changes suddenly.',
        'After flooding, nearby construction, a spill, or repairs to a well.',
        'You have old plumbing that might contain lead.',
        'Before buying treatment equipment, so you treat the actual problem.',
        'After installing treatment, to check that it works.',
      ] },
      { warn: 'If anyone becomes ill and water is suspected, stop drinking it and seek medical advice.' },
    ],
  },
]

export const safetyTopic = (id: string) => SAFETY.find((s) => s.id === id)

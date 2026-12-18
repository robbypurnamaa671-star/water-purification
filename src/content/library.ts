// Knowledge library: one entry per purification method. Written for non-specialists.
// Claims are deliberately general; actual performance depends on the specific product,
// its independent certification, the water being treated and maintenance.

export interface Method {
  id: string
  name: string
  tagline: string
  how: string[]
  reduces: string[]
  notReliable: string[]
  pros: string[]
  cons: string[]
  applications: string[]
  maintenance: string[]
  limitations: string[]
  recommended: string[]
}

export const METHODS: Method[] = [
  {
    id: 'sediment',
    name: 'Sediment filtration',
    tagline: 'Catches sand, silt, rust and other particles you can see.',
    how: [
      'Water passes through a porous cartridge (spun polypropylene, pleated fabric, string-wound or a screen). Particles larger than the openings are trapped.',
      'Cartridges are rated in microns (µm). A 5 µm filter traps finer particles than a 20 µm one. "Nominal" ratings catch most particles of that size; "absolute" ratings are stricter.',
      'It is usually the first stage of a system, protecting the stages after it from clogging.',
    ],
    reduces: ['Sand, silt and grit', 'Rust flakes and pipe scale', 'Visible cloudiness caused by larger particles', 'Load on carbon, membrane and UV stages that follow'],
    notReliable: ['Bacteria and viruses', 'Dissolved salts, metals and minerals (TDS)', 'Chemicals such as pesticides, solvents or chlorine', 'Very fine particles below the micron rating'],
    pros: ['Inexpensive and easy to replace', 'Extends the life of downstream filters', 'Improves the look of water with visible particles'],
    cons: ['Clogs faster with dirty water, reducing flow', 'Does nothing for dissolved contaminants', 'A used cartridge can grow bacteria if left too long'],
    applications: ['First stage of RO, UF and UV systems', 'Whole-house protection for pipes and appliances', 'Pre-treatment for well, river and rainwater'],
    maintenance: ['Replace when flow drops noticeably, pressure drop rises, or at the interval the manufacturer gives', 'Dirtier source water needs more frequent changes', 'Wash hands and the housing when changing; check the O-ring'],
    limitations: ['Removing particles does not make water safe to drink. Clear water can still carry germs and dissolved chemicals.'],
    recommended: ['Water with visible sand, silt or rust', 'Before any membrane or UV stage', 'As a cheap way to protect more expensive filters'],
  },
  {
    id: 'carbon',
    name: 'Activated carbon filtration',
    tagline: 'Improves taste and odor and reduces chlorine and many organic chemicals.',
    how: [
      'Activated carbon is charcoal treated to have a huge internal surface area. Many dissolved chemicals stick to that surface (adsorption) as water flows past.',
      'It comes as loose granules (GAC) or a compressed carbon block. Blocks usually have finer pores and longer contact time.',
      'Contact time matters: slower flow through more carbon generally means better reduction.',
    ],
    reduces: ['Chlorine and related taste and odor', 'Many organic chemicals such as some solvents and pesticides (product-specific)', 'Earthy or musty tastes and smells', 'Some disinfection by-products (product-specific)'],
    notReliable: ['Bacteria, viruses and parasites', 'Most dissolved minerals and salts (TDS)', 'Nitrate, fluoride and most heavy metals, unless a product is specifically certified for them', 'Hardness (scale)'],
    pros: ['Noticeably better taste and smell', 'Protects RO membranes from chlorine damage', 'Low cost and no electricity'],
    cons: ['Capacity runs out without any visible sign', 'Bacteria can grow inside the carbon', 'Exhausted carbon can release trapped chemicals'],
    applications: ['Pre-filter before RO membranes', 'Post-filter ("polishing") after RO storage tanks', 'Pitcher, faucet and under-sink filters for municipal water'],
    maintenance: ['Replace by the rated capacity (litres) or time, whichever comes first, as the manufacturer specifies', 'Do not wait for taste to change: capacity for many chemicals ends earlier', 'Flush a new cartridge as instructed to remove carbon fines'],
    limitations: ['Claims vary greatly between products. Check independent certification for each specific contaminant you need reduced.', 'Carbon alone is not a disinfection method.'],
    recommended: ['Treated municipal water with chlorine taste or odor', 'Before an RO membrane', 'When a lab test shows an organic chemical that a certified carbon product addresses'],
  },
  {
    id: 'ro',
    name: 'Reverse osmosis (RO)',
    tagline: 'A very fine membrane that reduces most dissolved salts and many contaminants.',
    how: [
      'Water pressure pushes water through a semi-permeable membrane. Water molecules pass; most dissolved ions and larger molecules are held back.',
      'The rejected contaminants are flushed away with a stream of wastewater (concentrate). This is why RO systems have a drain line.',
      'Household systems usually combine sediment and carbon pre-filters, the membrane, a storage tank and a carbon post-filter.',
    ],
    reduces: ['Dissolved salts and minerals (lowers TDS strongly)', 'Many metals such as lead, and arsenic (form matters), when certified for them', 'Nitrate and fluoride (product-specific)', 'Many larger organic molecules'],
    notReliable: ['Dissolved gases and some small organic chemicals pass through', 'It should not be relied on alone to disinfect: tiny seal or membrane defects can let microbes through', 'Contamination added after the membrane (tank, tubing, faucet)'],
    pros: ['Broad reduction of dissolved contaminants', 'Large, measurable drop in TDS', 'Widely available for under-sink use'],
    cons: ['Produces wastewater', 'Needs good water pressure; output drops in cold water', 'Removes beneficial minerals too; water can taste flat', 'Membranes are damaged by chlorine and fouled by hardness, iron and sediment'],
    applications: ['Under-sink drinking water systems', 'Water with high TDS or salinity', 'Treating specific dissolved contaminants identified by a lab test'],
    maintenance: ['Change pre-filters on schedule to protect the membrane', 'Membrane replacement interval depends on feed water and use; follow the manufacturer', 'Sanitize the system and tank periodically', 'Compare TDS before and after the membrane: a rising product TDS suggests membrane wear'],
    limitations: ['A low TDS reading after RO does not prove the water is free of microbes or of contaminants the membrane does not reject.', 'Rated output (for example 75 GPD) is measured under test conditions; real output is usually lower.'],
    recommended: ['High TDS, brackish or salty-tasting water', 'When a lab test shows nitrate, fluoride, arsenic or lead and a certified RO system addresses it', 'Drinking and cooking water only (not usually whole-house)'],
  },
  {
    id: 'uf',
    name: 'Ultrafiltration (UF)',
    tagline: 'A hollow-fiber membrane that blocks particles, bacteria and parasites.',
    how: [
      'Water flows through hollow fibers with tiny pores (roughly 0.01–0.1 µm). Particles, bacteria and protozoan cysts are physically blocked.',
      'Unlike RO, dissolved minerals pass through, so UF works at normal tap pressure and usually produces little or no wastewater.',
      'Some systems are flushed or back-washed to clear the membrane surface.',
    ],
    reduces: ['Turbidity and fine particles', 'Bacteria', 'Protozoa such as Giardia and Cryptosporidium', 'Some viruses, depending on pore size and certification'],
    notReliable: ['Dissolved salts, minerals and TDS', 'Dissolved metals such as arsenic or most lead in dissolved form', 'Nitrate, fluoride and most dissolved chemicals', 'Viruses, unless the product is certified for virus reduction'],
    pros: ['Keeps natural minerals', 'Works without electricity and with low pressure', 'Little or no wastewater'],
    cons: ['Fibers can foul or break; a broken fiber lets germs through unnoticed', 'Does not change TDS or remove dissolved chemicals', 'Needs a pre-filter for dirty water'],
    applications: ['Point-of-use filters for municipal or well water', 'Pre-treatment before RO in larger systems', 'Gravity and portable filters (product-specific)'],
    maintenance: ['Flush or back-wash as instructed', 'Replace the membrane on the manufacturer schedule or when flow drops', 'Protect from freezing, which can crack fibers'],
    limitations: ['Membrane integrity cannot be checked by eye. A damaged membrane may look normal.', 'TDS meters cannot confirm that UF is working, because UF does not change TDS.'],
    recommended: ['Water with microbial concerns but acceptable mineral content', 'As a barrier after sediment filtration', 'When you want to keep minerals'],
  },
  {
    id: 'uv',
    name: 'Ultraviolet (UV) purification',
    tagline: 'UV light inactivates bacteria, viruses and parasites without chemicals.',
    how: [
      'Water flows past a UV-C lamp inside a quartz sleeve. The light damages the genetic material of microorganisms so they cannot multiply.',
      'The dose depends on lamp strength, flow rate and how clear the water is. Particles can shade germs from the light.',
      'UV is usually the final stage, after sediment and carbon filters.',
    ],
    reduces: ['Bacteria such as E. coli', 'Viruses (at a sufficient dose)', 'Protozoa including Giardia and Cryptosporidium'],
    notReliable: ['Any chemical, metal or dissolved substance', 'Particles, color or taste', 'Germs shielded by cloudy, colored or iron-rich water', 'Contamination after the UV unit, because UV leaves no residual disinfectant'],
    pros: ['No chemicals added and no taste change', 'Effective against chlorine-resistant parasites', 'Low running cost'],
    cons: ['Needs electricity; no protection during a power cut', 'Needs clear pre-filtered water', 'Lamp output fades before the lamp visibly fails'],
    applications: ['Private wells and spring water', 'Final stage after RO or UF', 'Rainwater systems after filtration'],
    maintenance: ['Replace the lamp on the manufacturer schedule, even if it still glows', 'Clean the quartz sleeve regularly; scale and iron coat it and block light', 'Use the unit\'s alarm or sensor if it has one'],
    limitations: ['UV only works on the water passing through it at the right flow rate and clarity.', 'It does not remove chemical contaminants or heavy metals.'],
    recommended: ['Microbial risk in otherwise acceptable water (for example a well)', 'After filters that make the water clear', 'Where adding chemicals is not wanted'],
  },
  {
    id: 'boiling',
    name: 'Boiling',
    tagline: 'A dependable way to kill germs, but it does nothing for chemicals.',
    how: [
      'Heat kills or inactivates bacteria, viruses and parasites. Public health agencies such as the US CDC advise bringing water to a full rolling boil for 1 minute, or 3 minutes above about 2,000 m (6,500 ft).',
      'Let the water cool naturally and store it in a clean, covered container.',
      'If the water is cloudy, let it settle and pour off the clear water or filter it through a clean cloth first.',
    ],
    reduces: ['Bacteria', 'Viruses', 'Protozoa such as Giardia and Cryptosporidium'],
    notReliable: ['Heavy metals such as lead or arsenic', 'Nitrate, fluoride and salts', 'Pesticides, fuel and other chemicals', 'Particles and cloudiness'],
    pros: ['Needs only a pot and heat', 'Reliable against microbes when done correctly', 'Easy to understand during emergencies'],
    cons: ['Uses fuel or electricity and takes time', 'Small batches only', 'Water can be recontaminated after boiling'],
    applications: ['Boil-water advisories', 'Emergencies and travel', 'Untreated water when no other disinfection is available'],
    maintenance: ['Keep pots and storage containers clean', 'Use boiled water within a reasonable time and keep it covered'],
    limitations: ['Boiling does not remove chemical contaminants or heavy metals. Because some water evaporates, it can slightly concentrate them.', 'Do not boil water that is suspected of chemical or fuel contamination and assume it is safe.'],
    recommended: ['When authorities issue a boil-water advisory', 'When microbes are the concern and chemicals are not', 'Emergency use with no other treatment'],
  },
  {
    id: 'distillation',
    name: 'Distillation',
    tagline: 'Boils water and condenses the steam, leaving most impurities behind.',
    how: [
      'Water is boiled; the steam rises, leaves most dissolved substances behind, and is cooled back into liquid in a separate container.',
      'Many household distillers add a small carbon filter on the outlet to catch chemicals that evaporate with the steam.',
      'The residue left in the boiling chamber has to be cleaned out regularly.',
    ],
    reduces: ['Dissolved salts and minerals (very low TDS)', 'Most heavy metals', 'Nitrate and fluoride', 'Microorganisms'],
    notReliable: ['Volatile organic chemicals that boil with or before water, unless removed by venting or a carbon post-filter', 'Contamination in the collection container'],
    pros: ['Very broad reduction of dissolved substances', 'No membrane to foul', 'Consistent output quality when maintained'],
    cons: ['Slow and energy-intensive', 'Small daily output', 'Flat taste; no minerals', 'Scale builds up in the boiling chamber'],
    applications: ['Small amounts of drinking water from high-TDS sources', 'Laboratory, medical device or appliance use', 'Off-grid setups with solar stills'],
    maintenance: ['Descale the boiling chamber as instructed', 'Replace the carbon post-filter on schedule', 'Clean and sanitize the collection container'],
    limitations: ['Performance against specific volatile chemicals depends on the unit design. Check the manufacturer data.'],
    recommended: ['When very low mineral content is needed', 'Small households treating high-TDS water', 'As one option when lab tests show dissolved inorganic contaminants'],
  },
  {
    id: 'chemical',
    name: 'Chemical disinfection',
    tagline: 'Chlorine, chlorine dioxide or iodine products that kill germs in clear water.',
    how: [
      'A disinfectant is added to water and needs time to work (contact time). Effectiveness depends on the dose, the contact time, temperature, pH and clarity of the water.',
      'Chlorine-based products leave a small residual that helps protect stored water from recontamination.',
      'Products come as liquids, tablets or drops. Each product has its own instructions.',
    ],
    reduces: ['Most bacteria', 'Most viruses', 'Some protozoa, such as Giardia (Cryptosporidium is highly resistant to chlorine)'],
    notReliable: ['Cryptosporidium (chlorine) and other resistant parasites', 'Chemicals, heavy metals, salts or nitrate', 'Germs hidden inside particles in cloudy water'],
    pros: ['Light, cheap and portable', 'Residual protection in storage (chlorine)', 'Treats larger volumes than boiling'],
    cons: ['Taste and odor', 'Needs correct dose and waiting time', 'Products expire and lose strength'],
    applications: ['Emergency water treatment', 'Disinfecting storage tanks and wells (following official procedures)', 'Municipal treatment'],
    maintenance: ['Check the expiry date and storage conditions of the product', 'Store chemicals away from children and food'],
    limitations: ['This app gives no chemical doses. Doses differ between products and concentrations: follow the product label or official public health guidance exactly.', 'Never mix different disinfectant products.', 'Pre-filter cloudy water first; turbidity reduces effectiveness.'],
    recommended: ['When authorities recommend it', 'Emergency or travel situations, using a product made for drinking water', 'Protecting stored water from recontamination'],
  },
  {
    id: 'ceramic',
    name: 'Ceramic filtration',
    tagline: 'Porous ceramic that strains out particles, bacteria and parasites.',
    how: [
      'Water passes through ceramic with very small pores (often around 0.2–1 µm). Particles, bacteria and protozoa are trapped.',
      'Many ceramic candles include silver to slow bacterial growth on the surface and activated carbon in the core for taste.',
      'Common in gravity filters, where water drips from an upper container to a lower one.',
    ],
    reduces: ['Sediment and turbidity', 'Bacteria', 'Protozoa such as Giardia and Cryptosporidium'],
    notReliable: ['Viruses, which are smaller than the pores', 'Dissolved chemicals, metals, nitrate, fluoride and salts', 'Contamination entering through cracks or poor seals'],
    pros: ['No electricity or pressure needed', 'Cleanable and long-lasting', 'Suitable for rural or emergency use'],
    cons: ['Slow flow', 'Brittle; hairline cracks can let germs through', 'Not effective against viruses'],
    applications: ['Household gravity filters', 'Areas without reliable electricity', 'Pre-treatment before boiling or disinfection'],
    maintenance: ['Scrub the surface when flow slows, as instructed', 'Check for cracks regularly and replace if damaged', 'Replace when worn to the minimum thickness the manufacturer specifies'],
    limitations: ['Because viruses can pass, combine with disinfection (boiling, chlorine or UV) where viral contamination is possible.'],
    recommended: ['Off-grid households', 'Reducing particles and bacteria before disinfection', 'Water that is cloudy but otherwise low in chemicals'],
  },
  {
    id: 'multistage',
    name: 'Multi-stage filtration systems',
    tagline: 'Several methods in sequence, each covering what the others miss.',
    how: [
      'No single method handles every contaminant. Multi-stage systems put methods in an order where each stage protects or completes the next.',
      'A common under-sink layout is: sediment → carbon → RO membrane → post-carbon → UV. Others use sediment → UF → UV, or sediment → carbon only.',
      'The right combination depends on what is actually in your water, which only testing can tell you.',
    ],
    reduces: ['Depends entirely on the stages chosen and the certification of each product'],
    notReliable: ['Contaminants that none of the stages address', 'Anything, if a stage is overdue for maintenance or installed incorrectly'],
    pros: ['Broader coverage than any single method', 'Earlier stages extend the life of costlier ones', 'Can be designed around a lab test result'],
    cons: ['More components to maintain', 'Higher cost', 'Easy to over-buy stages that do not match the actual problem'],
    applications: ['Household drinking water systems', 'Well and rainwater systems', 'Small businesses such as refill stations, which may also be subject to local regulations'],
    maintenance: ['Each stage has its own schedule; track them separately', 'An overdue early stage shortens the life of later stages', 'Sanitize housings and tanks when changing cartridges'],
    limitations: ['No combination guarantees safe drinking water. Effectiveness depends on the equipment, the water source, the contaminants present, installation and maintenance.'],
    recommended: ['When tests show several types of problems (particles, chemicals, microbes)', 'When you want redundancy against microbes', 'Use the Filter System Planner to map out and track your setup'],
  },
]

export const method = (id: string) => METHODS.find((m) => m.id === id)

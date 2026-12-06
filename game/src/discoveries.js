// Field notes, anomaly profiles, the life the survey can catalogue, and what each surface site adds to the journal.

// One line per survey, written by the crew as they read the returns.
export const fieldNotes = [
  'A living ocean hides a pulse under its tides.',
  'The dunes keep the outline of a city no map shows.',
  'Ice fractures ring like a choir in the polar night.',
  'Cloud shadows race over a sea of liquid silver.',
  'The crust glows around a lattice of buried metal.',
  'Black pebbles hold the magnetism of a lost moon.',
  'A stone antenna waits for a voice from another age.',
  'Hand-cut fragments trail through the belt.',
  'Old hulls drift in formation around a cold star.',
  'Lightning draws brief coastlines on the cloud tops.',
  'A frozen lake holds the shadow of a vast spiral.',
  'A chain of craters runs in a perfect straight line.',
  'A ring of glass marks where something once landed.',
  'An old relay answers in three different voices.',
  'A mountain shadows a dry crater sea.',
  'Radar finds a river bed that last ran an age ago.',
  'A slow pulse rises from the night side.',
  'A metal seed rests under layers of blue salt.',
];

// Every anomaly pays the same (see anomalies.js); each has its own story and its own two verbs.
export const anomalyProfiles = [
  { name: 'Whispering Fold', intro: 'The fold carries a lane through impossible space.', dive: 'Dive into the fold', watch: 'Observe from a distance' },
  { name: 'Resonant Engine', intro: 'An abandoned engine still drinks the stellar wind.', dive: 'Tap the engine', watch: 'Record its design' },
  { name: 'Memory Tide', intro: "The signal replays a lost crew's last bearing.", dive: 'Follow the echo', watch: 'Listen from afar' },
  { name: 'Glass Current', intro: 'Bright shards orbit a tear in local gravity.', dive: 'Cross the current', watch: 'Map its motion' },
];

export const ANOMALY_TERMS = ['+18 fuel · +35 data · neighbours charted · hull −12', '+18 data · costs an extra day'];

// Life the survey can catalogue: one species seen from orbit and one found as fossils, per world type.
export function speciesFor(worldType, variant) {
  const pair = LIFE_FORMS[worldType] || LIFE_FORMS.rock;
  return pair[variant % pair.length];
}

const LIFE_FORMS = {
  ocean: [
    { name: 'Tide Lanterns', detail: 'Glowing mats that pulse in time with the distant signal.', hue: 172 },
    { name: 'Glass Medusae', detail: 'Clear drifters whose bells split the sunrise into rings.', hue: 196 },
  ],
  ice: [
    { name: 'Rime Choir', detail: 'Hollow ice reeds that sound a chord whenever the wind turns.', hue: 188 },
    { name: 'Frost Weavers', detail: 'Lattice crystals that copy their own shape across the ice.', hue: 210 },
  ],
  desert: [
    { name: 'Dune Glassmoths', detail: 'Moths with silica wings that bury themselves at noon.', hue: 36 },
    { name: 'Salt Spirals', detail: 'Fossil colonies that grew in rings for a million quiet years.', hue: 28 },
  ],
  lava: [
    { name: 'Ember Moss', detail: 'A rust-red moss that grows only on fresh basalt.', hue: 14 },
    { name: 'Cinder Grazers', detail: 'Slow fossil beasts with teeth of crystallised metal.', hue: 22 },
  ],
  rock: [
    { name: 'Mirror Lichen', detail: 'Lichen that flashes starlight back in patient patterns.', hue: 96 },
    { name: 'Gloam Shells', detail: 'Burrowing shells that hoard metal grains in spiral vaults.', hue: 58 },
  ],
  gas: [
    { name: 'Drift Medusae', detail: 'Gas-bag creatures riding the storm bands above the haze.', hue: 320 },
    { name: 'Ion Kites', detail: 'Charged filaments that hang for days in the upper air.', hue: 268 },
  ],
  ruin: [
    { name: 'Keeper Vines', detail: 'Vines that grow only along the carved walls, like guards.', hue: 136 },
    { name: 'Hollow Seeds', detail: 'Dormant pods holding a genome of another chemistry.', hue: 150 },
  ],
};

// What each kind of surface site adds to the journal when the rover samples it.
export const SITE_RECORDS = {
  vein: { category: 'relics', subtitle: 'Mineral find', art: 'crystal' },
  ruin: { category: 'relics', subtitle: 'Ruin site', art: 'array' },
  fossil: { category: 'life', subtitle: 'Fossil bed', art: 'fossil' },
  probe: { category: 'relics', subtitle: 'Lost machine', art: 'probe' },
  beacon: { category: 'signals', subtitle: 'Ancient beacon', art: 'beacon' },
  cache: { category: 'relics', subtitle: 'Buried cache', art: 'cache' },
};

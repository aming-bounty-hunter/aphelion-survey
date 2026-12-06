// Field notes, anomaly profiles, the life the survey can catalogue, and what each surface site adds to the journal.
export const fieldNotes = [
  'A living ocean hides a pulse under its tides.', 'The dunes keep the outline of a city no map shows.',
  'Ice fractures ring like a choir in the polar night.', 'Cloud shadows race over a sea of liquid silver.',
  'The crust glows around a lattice of buried metal.', 'Black pebbles hold the magnetism of a lost moon.',
  'A stone antenna waits for a voice from another age.', 'Old hulls drift in formation around a cold star.',
  'Lightning draws brief coastlines on the cloud tops.', 'A chain of craters runs in a perfect straight line.',
  'A ring of glass marks where something once landed.', 'An old relay answers in three different voices.',
  'Radar finds a river bed that last ran an age ago.', 'A slow pulse rises from the night side.',
];

// Every anomaly pays the same (see anomalies.js); each has its own story and its own two verbs.
export const anomalyProfiles = [
  { name: 'Whispering Fold', intro: 'The fold carries a lane through impossible space.', dive: 'Dive into the fold', watch: 'Observe from a distance' },
  { name: 'Resonant Engine', intro: 'An abandoned engine still drinks the stellar wind.', dive: 'Tap the engine', watch: 'Record its design' },
  { name: 'Memory Tide', intro: "The signal replays a lost crew's last bearing.", dive: 'Follow the echo', watch: 'Listen from afar' },
  { name: 'Glass Current', intro: 'Bright shards orbit a tear in local gravity.', dive: 'Cross the current', watch: 'Map its motion' },
];

export const ANOMALY_TERMS = ['+18 fuel · +35 data · neighbours charted · hull −12', '+18 data · costs an extra day'];

// One species seen from orbit and one found as fossils, per world type.
const LIFE_FORMS = {
  ocean: [['Tide Lanterns', 'Glowing mats that pulse in time with the signal.'], ['Glass Medusae', 'Clear drifters whose bells split the sunrise.']],
  ice: [['Rime Choir', 'Hollow ice reeds that sound when the wind turns.'], ['Frost Weavers', 'Crystals that copy their own shape across the ice.']],
  desert: [['Dune Glassmoths', 'Silica-winged moths that bury themselves at noon.'], ['Salt Spirals', 'Colonies that grew in rings for a million years.']],
  lava: [['Ember Moss', 'A rust-red moss that grows only on fresh basalt.'], ['Cinder Grazers', 'Slow beasts with teeth of crystallised metal.']],
  rock: [['Mirror Lichen', 'Lichen that flashes starlight back in patterns.'], ['Gloam Shells', 'Burrowing shells that hoard grains of metal.']],
  gas: [['Drift Medusae', 'Gas-bags riding the storm bands above the haze.'], ['Ion Kites', 'Charged filaments that hang for days aloft.']],
  ruin: [['Keeper Vines', 'Vines that grow only along the carved walls.'], ['Hollow Seeds', 'Dormant pods built on another chemistry.']],
};

export function speciesFor(worldType, variant) {
  const [name, detail] = (LIFE_FORMS[worldType] || LIFE_FORMS.rock)[variant % 2];
  return { name, detail };
}

// What each kind of surface site adds to the journal when the rover samples it.
export const SITE_RECORDS = {
  vein: { category: 'relics', subtitle: 'Mineral find', art: 'crystal' },
  ruin: { category: 'relics', subtitle: 'Ruin site', art: 'array' },
  fossil: { category: 'life', subtitle: 'Fossil bed', art: 'fossil' },
  probe: { category: 'relics', subtitle: 'Lost machine', art: 'probe' },
  beacon: { category: 'signals', subtitle: 'Ancient beacon', art: 'beacon' },
  cache: { category: 'relics', subtitle: 'Buried cache', art: 'cache' },
};

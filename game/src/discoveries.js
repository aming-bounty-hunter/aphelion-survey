// Original survey notes and anomaly profiles give each system its own expedition history.
export const fieldNotes=[
 'A living ocean hides a repeating pulse beneath its tides.',
 'The dunes keep the outline of a city no map remembers.',
 'A choir of ice fractures rings under the polar night.',
 'Cloud shadows race across a sea of liquid silver.',
 'The crust glows around a lattice of buried metal.',
 'Black pebbles carry the magnetism of a vanished moon.',
 'A stone antenna waits for a voice from another age.',
 'The belt holds a trail of hand-cut fragments.',
 'A ship graveyard drifts in formation around a cold star.',
 'A blue haze swallows the scanner pulse and returns it late.',
 'Lightning draws brief coastlines across the cloud tops.',
 'A frozen lake contains the shadow of a vast spiral.',
 'Dust moves against the wind near the old landing field.',
 'The station tender has painted stars on its airlock.',
 'A chain of craters traces an impossible straight line.',
 'The comet sheds a thin tail of luminous mineral grains.',
 'A ring of glass marks the place where something landed.',
 'An abandoned relay answers in three different voices.',
 'A mountain casts its shadow across an empty crater sea.',
 'Deep radar finds a river that has not flowed for ages.',
 'A metallic seed rests beneath layers of blue salt.',
 'A slow pulse comes from the night side of the world.',
 'Tiny fossils cluster around a dried thermal vent.',
 'The wreck holds a garden sealed behind cloudy glass.',
 'Dust grains align whenever the distant signal sounds.',
 'A ruined observatory still tracks an absent planet.',
 'The mineral seam hums in the rover’s magnetic field.',
 'A flare reveals writing on the inner edge of the ring.',
 'The probe found a shoreline beneath the ice sheet.',
 'A field of hollow towers sings in the evening wind.',
 'The scanner sees a second horizon below the first.',
 'Copper dust settles on the lander like fresh snow.',
 'An old beacon blinks once for every passing moon.',
 'The crew hears a rhythm in the static between stars.',
 'A fallen survey mast points toward the outer lanes.',
 'One small moon is warmer than its parent world.',
 'The distant storm carries an unusually regular echo.',
 'Ancient machinery sleeps below a plain of blue sand.',
 'A narrow canyon shelters a ribbon of unfamiliar life.',
 'The signal fades when the ship turns toward home.',
 'The gravity well bends a familiar constellation into a circle.',
 'A forgotten course correction remains in the wreck’s log.',
 'The crew marks another quiet light on the cabin wall.',
 'A fossil shell contains grains from a different star.'
];
export const anomalyProfiles=[
 {name:'WHISPERING FOLD',intro:'The fold carries a route through impossible space.',risk:'Gain 18 fuel and 35 data; lose 12 hull.',safe:'Gain 18 data safely; spend an extra day.'},
 {name:'RESONANT ENGINE',intro:'An abandoned engine is still gathering stellar wind.',risk:'Recover fuel and data; radiation damages the hull.',safe:'Record its design safely, at the cost of time.'},
 {name:'MEMORY TIDE',intro:'The signal is replaying a lost expedition’s last bearing.',risk:'Follow the echo for fuel and charted routes; risk hull.',safe:'Listen from a distance and preserve the crew.'},
 {name:'GLASS CURRENT',intro:'Bright fragments orbit a tear in the local gravity field.',risk:'Cross the current for fuel; the hull takes damage.',safe:'Map its motion for data and spend an extra day.'}
];

// Life the survey can catalogue: one species seen from orbit and one found as fossils, per world type.
export function speciesFor(worldType, variant) {
  const pair = LIFE_FORMS[worldType] || LIFE_FORMS.rock;
  return pair[variant % pair.length];
}

export const LIFE_FORMS = {
  ocean: [
    { name: 'Tide Lanterns', detail: 'Bioluminescent mats that pulse in time with the distant signal.', hue: 172 },
    { name: 'Glass Medusae', detail: 'Transparent drifters whose bells refract the sunrise into rings.', hue: 196 },
  ],
  ice: [
    { name: 'Rime Choir', detail: 'Hollow ice reeds that ring in chords whenever the wind turns.', hue: 188 },
    { name: 'Frost Weavers', detail: 'Lattice crystals that copy their own shape across the ice.', hue: 210 },
  ],
  desert: [
    { name: 'Dune Glassmoths', detail: 'Moths with silica wings that bury themselves at noon.', hue: 36 },
    { name: 'Salt Spirals', detail: 'Fossil colonies that grew in rings for a million quiet years.', hue: 28 },
  ],
  lava: [
    { name: 'Ember Moss', detail: 'A rust-red moss that only grows on freshly cooled basalt.', hue: 14 },
    { name: 'Cinder Grazers', detail: 'Slow fossil beasts with teeth of crystallised metal.', hue: 22 },
  ],
  rock: [
    { name: 'Mirror Lichen', detail: 'Lichen that flashes reflected starlight in patient patterns.', hue: 96 },
    { name: 'Gloam Shells', detail: 'Burrowing shells that hoard metal grains in spiral vaults.', hue: 58 },
  ],
  gas: [
    { name: 'Drift Medusae', detail: 'Gas-bag organisms riding the storm bands far above the haze.', hue: 320 },
    { name: 'Ion Kites', detail: 'Charged filaments that hang for days in the upper air.', hue: 268 },
  ],
  ruin: [
    { name: 'Keeper Vines', detail: 'Vines that grow only along the old carved walls, like guards.', hue: 136 },
    { name: 'Hollow Seeds', detail: 'Dormant pods holding a genome built on a different chemistry.', hue: 150 },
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
  glyph: { category: 'relics', subtitle: 'Vault key', art: 'key' },
  vault: { category: 'relics', subtitle: 'Sealed vault', art: 'lens' },
};

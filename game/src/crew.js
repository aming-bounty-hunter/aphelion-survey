// Crew roster: four specialists whose morale switches their skills on or off along the route.

export function planCrewRoster(seed) {
  return CREW_TEMPLATES.map((template, i) => ({ ...template, morale: 66 + ((seed * 7 + i * 13) % 13), note: template.intro }));
}

export const SKILL_THRESHOLD = 35;

export function crewMember(s, id) {
  return s.crew.find((m) => m.id === id) || null;
}

export function crewSkillActive(s, id) {
  const member = s.crew ? crewMember(s, id) : null;
  return Boolean(member && member.morale >= SKILL_THRESHOLD);
}

// Shift one specialist or the whole crew; an active medic softens losses the whole crew takes.
export function adjustCrewMorale(s, who, delta, note) {
  const change = who === 'all' && delta < 0 && crewSkillActive(s, 'medic') ? Math.round(delta * 0.6) : delta;
  for (const member of s.crew.filter((m) => who === 'all' || m.id === who)) {
    const before = member.morale;
    member.morale = Math.max(0, Math.min(100, member.morale + change));
    if (note) member.note = note;
    if (before >= SKILL_THRESHOLD && member.morale < SKILL_THRESHOLD) {
      s.message = { title: `${member.name.split(' ')[0]} is off duty`, detail: `Morale below ${SKILL_THRESHOLD}: the ${member.role.toLowerCase()} skill is offline.`, time: 4 };
    }
  }
}

export function crewMood(member) {
  if (member.morale >= 80) return 'INSPIRED';
  if (member.morale >= 55) return 'STEADY';
  return member.morale >= SKILL_THRESHOLD ? 'UNEASY' : 'SHAKEN';
}

// Each jump tires the crew; the medic restores spirits and the engineer patches the hull in transit.
export function applyJumpCrewEffects(s) {
  adjustCrewMorale(s, 'all', -(4 + (s.days > 40 ? 3 : 0)));
  if (crewSkillActive(s, 'medic')) adjustCrewMorale(s, 'all', 6, 'Teo kept the watch rotation gentle.');
  if (s.fuel < 15) adjustCrewMorale(s, 'pilot', -8, 'Rook keeps checking the fuel gauge.');
  const repaired = crewSkillActive(s, 'engineer') ? Math.min(5, 100 - s.hull) : 0;
  s.hull += repaired;
  return { repaired };
}

const CHEERS = {
  life: ['xeno', 5, 'Ilse is cataloguing late into the night.'],
  surface: ['xeno', 5, 'Ilse is cataloguing late into the night.'],
  fragment: ['all', 4, 'The signal grows clearer.'],
  vault: ['all', 8, 'The vault opened. Nobody can sleep.'],
  contract: ['all', 3, 'A paid contract lifts the mood.'],
  hazard: ['all', -5, 'The hull is still ringing.'],
};

export function celebrateDiscovery(s, kind) {
  if (CHEERS[kind] && s.crew) adjustCrewMorale(s, ...CHEERS[kind]);
}

export function grantShoreLeave(s) {
  const tired = s.crew.filter((m) => m.morale < 82);
  for (const member of tired) member.morale = 82;
  return tired.length > 0;
}

export function averageMorale(s) {
  return Math.round(s.crew.reduce((sum, m) => sum + m.morale, 0) / s.crew.length);
}

const crewmate = (id, name, role, skill, effect, intro, color, skin, hair, suit) => ({
  id, name, role, skill, effect, intro, color, look: { skin, hair, suit, visor: color },
});

export const CREW_TEMPLATES = [
  crewmate('pilot', 'Rook Adeyemi', 'PILOT', 'Efficient burns', '−15% jump fuel', 'Plots every jump twice.', '#9fd2ff', '#8d5a3b', '#1c1412', '#3f6f8f'),
  crewmate('engineer', 'Mira Voss', 'ENGINEER', 'Field repairs', '+5 hull per jump', 'Talks to the drive coils.', '#f4cb8e', '#e2b48f', '#b4542f', '#8a6a3c'),
  crewmate('xeno', 'Ilse Kaarto', 'XENOLOGIST', 'Field science', '+8 data per sample', 'Keeps a jar for everything.', '#9ff0b4', '#f0cfb2', '#e8e2cf', '#4f7d5b'),
  crewmate('medic', 'Teo Banerji', 'MEDIC', 'Steady crew', '+6 morale per jump', 'Brews tea at every jump.', '#ffb8d0', '#b07a52', '#2a2420', '#7c4f69'),
];

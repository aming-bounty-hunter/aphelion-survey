// Crew roster: four specialists whose morale switches their skills on or off along the route.

export const SKILL_THRESHOLD = 35;

export function planCrewRoster(seed) {
  return CREW_TEMPLATES.map((template, i) => ({
    ...template,
    morale: 66 + ((seed * 7 + i * 13) % 13),
    note: template.intro,
  }));
}

export function crewMember(s, id) {
  return (s.crew || []).find((m) => m.id === id) || null;
}

export function crewSkillActive(s, id) {
  const member = crewMember(s, id);
  return Boolean(member && member.morale >= SKILL_THRESHOLD);
}

// A positive or negative shift for one specialist or the whole crew; the medic softens group losses.
export function adjustCrewMorale(s, who, delta, note) {
  if (!s.crew) return;
  let change = delta;
  if (who === 'all' && delta < 0 && crewSkillActive(s, 'medic')) change = Math.round(delta * 0.6);
  for (const member of s.crew) {
    if (who !== 'all' && member.id !== who) continue;
    const before = member.morale;
    member.morale = Math.max(0, Math.min(100, member.morale + change));
    if (note) member.note = note;
    if (before >= SKILL_THRESHOLD && member.morale < SKILL_THRESHOLD) {
      s.message = { title: member.role + ' SKILL OFFLINE', detail: member.name + ' is too shaken to work.', time: 4 };
    }
  }
}

export function crewMood(member) {
  if (member.morale >= 80) return 'INSPIRED';
  if (member.morale >= 55) return 'STEADY';
  if (member.morale >= SKILL_THRESHOLD) return 'UNEASY';
  return 'SHAKEN';
}

// Each jump tires the crew; the medic restores spirits and the engineer patches the hull in transit.
export function applyJumpCrewEffects(s) {
  const late = s.days > 40 ? 3 : 0;
  adjustCrewMorale(s, 'all', -(4 + late));
  if (crewSkillActive(s, 'medic')) adjustCrewMorale(s, 'all', 6, 'Teo kept the watch rotation gentle.');
  if (s.fuel < 15) adjustCrewMorale(s, 'pilot', -8, 'Rook keeps checking the fuel gauge.');
  let repaired = 0;
  if (crewSkillActive(s, 'engineer') && s.hull < 100) {
    repaired = Math.min(5, 100 - s.hull);
    s.hull += repaired;
  }
  return { repaired };
}

export function celebrateDiscovery(s, kind) {
  if (kind === 'life' || kind === 'surface') adjustCrewMorale(s, 'xeno', 5, 'Ilse is cataloguing late into the night.');
  if (kind === 'fragment') adjustCrewMorale(s, 'all', 4, 'The signal grows clearer.');
  if (kind === 'vault') adjustCrewMorale(s, 'all', 8, 'The vault opened. Nobody can sleep.');
  if (kind === 'contract') adjustCrewMorale(s, 'all', 3, 'A paid contract lifts the mood.');
  if (kind === 'hazard') adjustCrewMorale(s, 'all', -5, 'The hull is still ringing.');
}

export function grantShoreLeave(s) {
  if (!s.crew) return false;
  let lifted = false;
  for (const member of s.crew) {
    if (member.morale < 82) {
      member.morale = 82;
      lifted = true;
    }
  }
  return lifted;
}

export function averageMorale(s) {
  if (!s.crew || !s.crew.length) return 0;
  return Math.round(s.crew.reduce((sum, m) => sum + m.morale, 0) / s.crew.length);
}

export const CREW_TEMPLATES = [
  {
    id: 'pilot',
    name: 'Rook Adeyemi',
    role: 'PILOT',
    skill: 'Efficient burns',
    effect: '−15% jump fuel',
    intro: 'Plots every jump twice.',
    color: '#9fd2ff',
    look: { skin: '#8d5a3b', hair: '#1c1412', suit: '#3f6f8f', visor: '#9fd2ff' },
  },
  {
    id: 'engineer',
    name: 'Mira Voss',
    role: 'ENGINEER',
    skill: 'Field repairs',
    effect: '+5 hull per jump',
    intro: 'Talks to the drive coils.',
    color: '#f4cb8e',
    look: { skin: '#e2b48f', hair: '#b4542f', suit: '#8a6a3c', visor: '#f4cb8e' },
  },
  {
    id: 'xeno',
    name: 'Ilse Kaarto',
    role: 'XENOLOGIST',
    skill: 'Field science',
    effect: '+8 data per sample',
    intro: 'Keeps a jar for everything.',
    color: '#9ff0b4',
    look: { skin: '#f0cfb2', hair: '#e8e2cf', suit: '#4f7d5b', visor: '#9ff0b4' },
  },
  {
    id: 'medic',
    name: 'Teo Banerji',
    role: 'MEDIC',
    skill: 'Steady crew',
    effect: '+6 morale per jump',
    intro: 'Brews tea at every jump.',
    color: '#ffb8d0',
    look: { skin: '#b07a52', hair: '#2a2420', suit: '#7c4f69', visor: '#ffb8d0' },
  },
];

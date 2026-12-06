// Expedition journal: the lasting record of worlds, life, relics, signals and phenomena the crew finds.

export function recordJournalEntry(s, category, key, fields) {
  if (!s.journal) s.journal = { entries: [], fresh: 0 };
  if (s.journal.entries.some((e) => e.key === key)) return false;
  const system = s.systems[s.system];
  s.journal.entries.push({
    key,
    category,
    title: fields.title,
    subtitle: fields.subtitle || '',
    detail: fields.detail || '',
    art: fields.art || { kind: category },
    system: fields.systemName || system.name,
    day: Math.floor(s.days) + 1,
  });
  s.journal.fresh = 6;
  return true;
}

export function journalEntries(s, categoryId) {
  const all = s.journal ? s.journal.entries : [];
  return all.filter((e) => e.category === categoryId).slice().reverse();
}

export function journalCompletion(s) {
  const byCategory = {};
  let found = 0;
  let total = 0;
  for (const cat of JOURNAL_CATEGORIES) {
    const count = journalEntries(s, cat.id).length;
    byCategory[cat.id] = { count, total: cat.total };
    found += Math.min(count, cat.total);
    total += cat.total;
  }
  return { overall: found / total, found, total, byCategory };
}

// Final grade weighs what was recorded against the days, hull and crew it cost.
export function rateExpedition(s) {
  const record = journalCompletion(s).overall;
  const crew = s.crew || [];
  const morale = crew.length ? crew.reduce((sum, m) => sum + m.morale, 0) / crew.length : 60;
  const contracts = s.contracts ? s.contracts.done.length : 0;
  const score = Math.round(
    record * 45 +
      Math.max(0, (60 - s.days) / 60) * 22 +
      (s.hull / 100) * 10 +
      (morale / 100) * 10 +
      Math.min(3, contracts) * 4 +
      (s.vault && s.vault.opened ? 5 : 0),
  );
  const tiers = [
    [72, 'S', 'LUMINARY'],
    [58, 'A', 'PATHFINDER'],
    [44, 'B', 'SURVEYOR'],
    [0, 'C', 'DRIFTER'],
  ];
  const [, letter, title] = tiers.find(([min]) => score >= min);
  return { score, letter, title, record, morale: Math.round(morale), contracts };
}

export function journalCategory(id) {
  return JOURNAL_CATEGORIES.find((c) => c.id === id) || JOURNAL_CATEGORIES[0];
}

export const JOURNAL_CATEGORIES = [
  { id: 'worlds', title: 'WORLDS', blurb: 'Planet profiles from survey scans', total: 32, color: '#8fe6d6', icon: '◍' },
  { id: 'life', title: 'LIFE', blurb: 'Species, colonies and fossils', total: 10, color: '#9ff0b4', icon: '❦' },
  { id: 'relics', title: 'RELICS', blurb: 'Ruins, wrecks and artifacts', total: 10, color: '#f4cb8e', icon: '⌂' },
  { id: 'signals', title: 'SIGNALS', blurb: 'Fragments, bearings and rumours', total: 8, color: '#ffb565', icon: '✦' },
  { id: 'phenomena', title: 'PHENOMENA', blurb: 'Anomalies and stellar hazards', total: 8, color: '#d8bcff', icon: '✺' },
];

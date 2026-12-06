// The sealed vault: two glyph keys from different systems unlock a ruin holding the Aphelion Lens.
import { addLog, say } from './log.js';
import { recordJournalEntry } from './journal.js';
import { celebrateDiscovery } from './crew.js';
import { triangulateOriginSignal } from './triangulation.js';

export function placeSealedVault(seed) {
  const pool = [1, 2, 4, 5, 6];
  const first = pool[seed % pool.length];
  let second = pool[(seed * 3 + 2) % pool.length];
  if (second === first) second = pool[(pool.indexOf(first) + 2) % pool.length];
  return { system: seed % 2 ? 7 : 12, keySystems: [first, second], keys: [], known: false, opened: false };
}

// The special surface sites a primary world carries: a glyph key, or the vault door itself.
export function vaultSitesFor(s, systemId, planet) {
  const vault = s.vault;
  if (planet.id !== 0) return [];
  if (vault.keySystems.includes(systemId) && !vault.keys.includes(systemId)) {
    const numeral = vault.keySystems.indexOf(systemId) ? 'II' : 'I';
    return [{ type: 'glyph', name: 'GLYPH KEY ' + numeral, detail: 'A carved key-stone hums when the rover lamp touches it.', reward: 'glyph' }];
  }
  if (systemId === vault.system && !vault.opened) {
    return [{ type: 'vault', name: 'SEALED VAULT', detail: 'A door of fused glass waits for two glyph keys.', reward: 'vault' }];
  }
  return [];
}

export function revealVaultRumour(s) {
  const vault = s.vault;
  if (vault.known) return false;
  vault.known = true;
  const [a, b, door] = [...vault.keySystems, vault.system].map((id) => s.systems[id]);
  for (const sys of [a, b, door]) sys.known = Math.max(1, sys.known);
  addLog(s, 'LOGBOOK DECODED', `A vault at ${door.name}; its keys rest at ${a.name} and ${b.name}.`, 'RELIC');
  recordJournalEntry(s, 'relics', 'vault-rumour', {
    title: 'The Reliquary Logbook', subtitle: 'Salvaged from a drifting wreck', art: { kind: 'relic', glyph: 'logbook' },
    detail: `The last entry names a sealed vault on ${door.planets[0].name} at ${door.name}. Two glyph keys lie on ${a.planets[0].name} and ${b.planets[0].name}.`,
  });
  return true;
}

export function collectGlyphKey(s, systemId) {
  const vault = s.vault;
  if (vault.keys.includes(systemId)) return false;
  vault.keys.push(systemId);
  vault.known = true;
  const count = vault.keys.length;
  addLog(s, `GLYPH KEY ${count} / 2`, count >= 2 ? 'Both keys found. The vault can be opened.' : 'One more key remains.', 'RELIC');
  recordJournalEntry(s, 'relics', 'glyph-key-' + systemId, {
    title: count === 1 ? 'Glyph Key I' : 'Glyph Key II', subtitle: 'Carved key-stone', art: { kind: 'relic', glyph: 'key' },
    detail: 'Spiral glyphs cut by a patient hand. It warms when pointed toward ' + s.systems[vault.system].name + '.',
  });
  return true;
}

export function openSealedVault(s) {
  const vault = s.vault;
  if (vault.opened) return false;
  if (vault.keys.length < 2) return say(s, 'VAULT SEALED', `It needs two glyph keys. You carry ${vault.keys.length}.`);
  vault.opened = true;
  s.data += 40;
  s.fragments += 1;
  addLog(s, 'THE VAULT OPENS', 'The Aphelion Lens focuses the signal into a bearing.', 'RELIC');
  recordJournalEntry(s, 'relics', 'aphelion-lens', {
    title: 'The Aphelion Lens', subtitle: 'Recovered from the sealed vault', art: { kind: 'relic', glyph: 'lens' },
    detail: 'A disc of folded glass that bends the signal into a single line. It counts as a fragment.',
  });
  triangulateOriginSignal(s, s.system, 'lens');
  celebrateDiscovery(s, 'vault');
  return true;
}

export function vaultSummary(s) {
  const vault = s.vault;
  if (!vault.known) return null;
  return vault.opened ? 'OPEN · LENS FOUND' : `KEYS ${vault.keys.length}/2 · ${s.systems[vault.system].name.toUpperCase()}`;
}

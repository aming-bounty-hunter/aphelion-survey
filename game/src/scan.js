// Three scan levels reveal contacts, survey resources and recover signal fragments.
import { addLog, say } from "./log.js";
import { descriptions } from "./universe.js";
import { nearestContact } from "./ship.js";
import { fieldNotes } from "./discoveries.js";
export function scan(s) {
  if (s.scanCooldown > 0) return false;
  const sys = s.systems[s.system];
  if (sys.scanLevel === 3) {
    if (sys.type !== "nebula") {
      return say(
        s,
        "SCAN ARRAY COMPLETE",
        "All three scan levels are already recorded here.",
      );
    }
    if (s.fuel < 2) {
      return say(s, "INSUFFICIENT FUEL", "A nebula sweep needs 2 fuel.");
    }
    s.fuel -= 2;
    s.scanCooldown = 1;
    s.ring = .01;
    for (const p of sys.planets) {
      if (Math.hypot(p.x - s.ship.x, p.y - s.ship.y) < p.r + 300) p.level = 3;
    }
    for (const c of sys.contacts) {
      if (Math.hypot(c.x - s.ship.x, c.y - s.ship.y) < 300) c.revealed = true;
    }
    addLog(
      s,
      "LOCAL NEBULA SWEEP",
      "The cloud masks distant contacts; fly closer to reveal them.",
      "SCAN",
    );
    return true;
  }
  const level = (sys.scanLevel || 0) + 1,
    cost = [0, 1, 3, 6][level] + (sys.type === "nebula" ? 2 : 0);
  if (s.fuel < cost) {
    return say(s, "INSUFFICIENT FUEL", "Scanner needs more fuel.");
  }
  s.fuel -= cost;
  s.days += [0, .1, .3, .6][level];
  sys.scanLevel = level;
  if (level === 1 && sys.edges.length) {
    s.rumour = null;
    const e = sys.edges.find((e) =>
      s.systems[e.to].fragment && !s.systems[e.to].fragmentFound
    );
    if (e) {
      s.systems[e.to].known = Math.max(1, s.systems[e.to].known);
      s.rumour = s.systems[e.to].name;
    }
  }
  s.scanCooldown = 1;
  s.ring = .01;
  let count = 0;
  for (const p of sys.planets) {
    if (
      Math.hypot(p.x - s.ship.x, p.y - s.ship.y) <
        p.r + (sys.type === "nebula" ? 300 : 520) + (s.scanner ? 140 : 0)
    ) {
      p.level = Math.max(p.level, level);
      count++;
    }
  }
  for (const c of sys.contacts) {
    if (
      Math.hypot(c.x - s.ship.x, c.y - s.ship.y) <
        (sys.type === "nebula" ? 300 : 520) + (s.scanner ? 140 : 0)
    ) c.revealed = true;
  }
  if (level === 1) {
    s.data += 8;
    addLog(
      s,
      "PING RETURNS",
      s.rumour
        ? `A faint bearing points toward ${s.rumour}.`
        : `${count} worlds and nearby contacts identified.`,
      "SCAN",
    );
  } else if (level === 2) {
    const reward = sys.type === "ruins" ? 20 : 12;
    s.data += reward;
    const surveyed = sys.planets.find((p) => p.level >= 2);
    if (!surveyed) {
      addLog(
        s,
        "SIGNAL OBSCURED",
        "The nebula masks distant worlds. Fly closer and sweep again.",
        "SCAN",
      );
      return true;
    }
    s.target = surveyed;
    s.surveyCardTime = 12;
    const note = s.system === 0
      ? fieldNotes[0]
      : fieldNotes[(s.system * 3 + s.seed) % fieldNotes.length];
    addLog(s, "SURVEY COMPLETE", note, "DISCOVERY");
    s.event = {
      title: surveyed.name.toUpperCase() + " SURVEYED",
      detail: note,
      reward: `+${reward} DATA / WORLD PROFILE`,
      time: 7,
    };
  } else {
    s.data += 15;
    if (sys.fragment && !sys.fragmentFound) {
      sys.fragmentFound = true;
      s.fragments++;
      if (s.fragments >= 3) s.systems[15].known = 2;
      addLog(
        s,
        "SIGNAL FRAGMENT " + s.fragments + "/3",
        "A bearing points deeper into the Reach.",
        "FRAGMENT",
      );
    } else {addLog(
        s,
        "DEEP SCAN COMPLETE",
        "Subsurface readings added to the archive.",
        "SCAN",
      );}
  }
  return true;
}
export function interact(s) {
  const { contact, distance } = nearestContact(s);
  if (!contact || distance > 190) {
    return say(s, "OUT OF RANGE", "Approach a contact within 190 km.");
  }
  if (contact.type === "anomaly") {
    if (!contact.revealed) {
      return say(s, "UNKNOWN SIGNATURE", "Ping the contact first.");
    }
    if (contact.used) {
      return say(s, "FOLD QUIET", "This anomaly has been studied.");
    }
    s.mode = "anomaly";
    return;
  }
  if (contact.type === "wreck") {
    if (!contact.revealed) {
      return say(s, "UNKNOWN SIGNATURE", "Ping the contact first.");
    }
    if (contact.used) {
      return say(s, "SALVAGE COMPLETE", "Nothing remains aboard.");
    }
    contact.used = true;
    const minerals = Math.min(
      s.maxCargo - s.cargo,
      s.systems[s.system].type === "derelict" ? 15 : 10,
    );
    s.cargo += minerals;
    s.data += 20;
    s.days += .4;
    addLog(
      s,
      "RELIQUARY SALVAGED",
      `Recovered ${minerals} minerals and 20 data.`,
      "SALVAGE",
    );
    return "salvage";
  }
  if (contact.type === "belt") {
    if (contact.used) {
      return say(s, "BELT DEPLETED", "This seam has been harvested.");
    }
    contact.used = true;
    const minerals = Math.min(
      s.maxCargo - s.cargo,
      s.systems[s.system].type === "belt" ? 15 : 10,
    );
    s.cargo += minerals;
    s.days += .5;
    addLog(
      s,
      "MINERAL SEAM HARVESTED",
      `${minerals} minerals added to the hold.`,
      "RESOURCE",
    );
    return;
  }
  if (contact.r && s.system !== 15) {
    if (contact.level < 2) {
      return say(s, "SURVEY REQUIRED", "Scan twice, then hold E to descend.");
    }
    return;
  }
  if (!contact.level) {
    return say(s, "SIGNATURE UNKNOWN", "Scan before deploying a probe.");
  }
  if (contact.sampled) {
    return say(s, "SURVEY COMPLETE", "This world has already been sampled.");
  }
  contact.sampled = true;
  s.data += 25;
  s.days += .5;
  if (contact.type === "ice") s.cargo = Math.min(s.maxCargo, s.cargo + 10);
  addLog(
    s,
    contact.name.toUpperCase() + " SURVEYED",
    descriptions[contact.type],
    "DISCOVERY",
  );
  if (s.system === 15) {
    if (s.fragments >= 3) {
      s.mode = "win";
      addLog(
        s,
        "THE ORIGIN ANSWERS",
        "The Reach remembers. Your chart will guide others home.",
        "MISSION",
      );
      return "win";
    }
    say(
      s,
      "SIGNAL INCOMPLETE",
      "Gather three signal fragments in other systems.",
    );
    contact.sampled = false;
  }
}

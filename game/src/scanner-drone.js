// Scanner drone: a short sortie from the rover that uncovers buried sites and labels what each holds.
import { addLog, say } from './log.js';

export const DRONE_BATTERY_COST = 8;
const DRONE_SPEED = 300;
const DRONE_SORTIE_SECONDS = 2.6;
const DRONE_SCAN_RADIUS = 190;

export function launchScannerDrone(s) {
  const rover = s.rover;
  if (!rover) return false;
  if (rover.drone && rover.drone.active) return say(s, 'DRONE AIRBORNE', 'Wait for the drone to return.');
  if (rover.battery < DRONE_BATTERY_COST + 4) return say(s, 'BATTERY TOO LOW', 'The drone needs 8 battery to fly.');
  rover.battery -= DRONE_BATTERY_COST;
  rover.drone = { x: rover.x, height: 0, dir: rover.facing || 1, time: 0, active: true, found: 0 };
  return true;
}

export function updateScannerDrone(s, dt) {
  const rover = s.rover;
  const drone = rover && rover.drone;
  if (!drone || !drone.active) return;
  drone.time += dt;
  const outbound = drone.time < DRONE_SORTIE_SECONDS;
  drone.height = Math.min(120, drone.height + dt * 160);
  if (outbound) {
    drone.x += drone.dir * DRONE_SPEED * dt;
  } else {
    const back = rover.x - drone.x;
    drone.x += Math.sign(back) * Math.min(Math.abs(back), DRONE_SPEED * 1.2 * dt);
    if (Math.abs(back) < 8) finishSortie(s, drone);
  }
  for (const site of s.surface.sites) {
    if (Math.abs(site.x - drone.x) > DRONE_SCAN_RADIUS || site.scanned) continue;
    site.scanned = true;
    if (site.hidden) {
      site.hidden = false;
      drone.found++;
      addLog(s, 'DRONE FOUND ' + site.name, 'A buried signature now glows on the surface.', 'SURFACE');
    }
  }
}

function finishSortie(s, drone) {
  drone.active = false;
  if (!drone.found) say(s, 'DRONE DOCKED', 'Scanned sites now show what they hold.');
}

export function siteRewardLabel(site) {
  if (!site.scanned) return 'UNSCANNED SITE';
  return REWARD_LABELS[site.reward] || 'SURVEY DATA';
}

const REWARD_LABELS = {
  minerals: 'MINERALS + DATA',
  hint: 'ROUTE CHART',
  data: 'SURVEY DATA',
  glyph: 'GLYPH KEY',
  vault: 'VAULT DOOR',
  cache: 'FUEL CACHE',
};

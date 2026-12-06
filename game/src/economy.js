// Route economy: jump costs, refining, station repairs and refuels, and the drive upgrade catalogue.
import { addLog, say } from './log.js';
import { crewSkillActive } from './crew.js';

// Jump fuel: drive upgrade, the pilot's efficient burns and a retuned drive all shave the cost.
export function routeCost(s, edge) {
  const drive = s.drive ? 0.75 : 1;
  const pilot = crewSkillActive(s, 'pilot') ? 0.85 : 1;
  const retune = s.retunedJumps > 0 ? 4 : 0;
  return Math.max(4, Math.ceil(edge.cost * drive * pilot) - retune);
}

export function repairCost(s) {
  return crewSkillActive(s, 'engineer') ? 6 : 12;
}
export function jump(s,target){const edge=s.systems[s.system].edges.find(e=>e.to===target);if(!edge)return say(s,'NO DIRECT ROUTE','Select a linked system.');const cost=routeCost(s,edge);if(s.fuel<cost)return say(s,'INSUFFICIENT FUEL',`This jump needs ${cost} fuel.`);s.fuel-=cost;
 if (s.retunedJumps > 0) s.retunedJumps -= 1;
s.days+=edge.days;s.system=target;const sys=s.systems[target];sys.visited=true;sys.known=2;for(const e of sys.edges)s.systems[e.to].known=Math.max(1,s.systems[e.to].known);Object.assign(s.ship,{x:-100,y:30,vx:12,vy:0,angle:0});Object.assign(s.camera,{x:-100,y:30});s.target=null;s.autopilot=false;s.mode='flight';addLog(s,sys.name.toUpperCase()+' ARRIVAL',`${cost} fuel / ${edge.days} days. New contacts ahead.`, 'ROUTE');return true;}
export function service(s,kind){if(kind==='refuel'){if(s.fuel>=s.maxFuel-1)return say(s,'TANK FULL','The fuel tank is already full.');if(s.data<15)return say(s,'INSUFFICIENT DATA','Refuel costs 15 data.');s.data-=15;s.fuel=s.maxFuel;addLog(s,'TANKS TOPPED OFF','Tender filled the drive reserves.','STATION');}if(kind==='repair'){
  const cost = repairCost(s);
  if (s.hull >= 100) return say(s, 'HULL INTACT', 'No repairs are needed.');
  if (s.data < cost) return say(s, 'INSUFFICIENT DATA', `Repairs cost ${cost} data.`);
  s.data -= cost;
s.hull=100;addLog(s,'HULL REPAIRED','Station crews restored integrity.','STATION');}}
// Station upgrades trade survey data for lasting changes to the Lantern.
export const upgrades = [
  { name: 'EXPANDED TANK', cost: 35, detail: '+30 fuel capacity', key: 'tank' },
  { name: 'EFFICIENT DRIVE', cost: 40, detail: 'Jump fuel cost −25%', key: 'drive' },
  { name: 'LONG-RANGE SCANNER', cost: 30, detail: '+140 km scan radius', key: 'scanner' },
  { name: 'HULL PLATING', cost: 35, detail: 'Halves hazard damage', key: 'plating' },
  { name: 'CARGO HOLD', cost: 25, detail: '+20 mineral capacity', key: 'hold' },
];

export function buyUpgrade(s, index) {
  const u = upgrades[index];
  if (!u) return false;
  if (s[u.key]) return say(s, 'ALREADY INSTALLED', u.name + ' is fitted.');
  if (s.data < u.cost) return say(s, 'INSUFFICIENT DATA', `Requires ${u.cost} data.`);
  s.data -= u.cost;
  s[u.key] = true;
  if (u.key === 'tank') {
    s.maxFuel += 30;
    s.fuel += 30;
  }
  if (u.key === 'hold') s.maxCargo += 20;
  addLog(s, u.name + ' INSTALLED', u.detail + '.', 'STATION');
  return true;
}

export function refine(s){if(s.cargo<5)return say(s,'NO MINERALS','Salvage or survey ice to collect minerals.');if(s.fuel>=s.maxFuel-1)return say(s,'TANK FULL','Save those minerals for later.');s.cargo-=5;s.fuel=Math.min(s.maxFuel,s.fuel+7);s.days+=.25;addLog(s,'MINERALS REFINED','5 cargo converted to 7 fuel.','RESOURCE');}

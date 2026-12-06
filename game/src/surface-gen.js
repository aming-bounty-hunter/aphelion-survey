// Seeded surface expeditions: terrain palette, site placement and recoverable findings.
import { random } from './universe.js';
import { createTerrain } from './surface-environment.js';
const palettes={
 ocean:{sky:['#163b54','#6d9d9f','#f5bd91'],far:'#486a75',mid:'#2c535d',ground:'#263c43',accent:'#83dbcf',hazard:'salt squalls'},
 desert:{sky:['#3e294d','#ae6c65','#ffd197'],far:'#a75e5e',mid:'#754954',ground:'#563743',accent:'#ffcf90',hazard:'dust storms'},
 ice:{sky:['#132c54','#578fa6','#d4dfe2'],far:'#648d9f',mid:'#3a6579',ground:'#254958',accent:'#bcf7ef',hazard:'whiteout storms'},
 lava:{sky:['#311b32','#8e4743','#f6a063'],far:'#7d3f42',mid:'#502d36',ground:'#35232c',accent:'#ffad64',hazard:'geothermal heat'},
 rock:{sky:['#26263c','#796878','#d7ac9f'],far:'#665966',mid:'#494451',ground:'#353743',accent:'#eacb9d',hazard:'abrasive wind'},
 gas:{sky:['#292444','#8b677d','#e7b49c'],far:'#795e75',mid:'#574757',ground:'#393c4b',accent:'#f5d1a4',hazard:'charged winds'},
 ruin:{sky:['#182b40','#577d80','#d6b78d'],far:'#526b69',mid:'#334d50',ground:'#293e42',accent:'#e9d4a5',hazard:'static storms'}
};
const finds=[
 {type:'vein',name:'PRISM VEIN',detail:'Crystals grow in the shadow of an ancient impact.',reward:'minerals'},
 {type:'ruin',name:'BURIED ARRAY',detail:'A silent antenna still points beyond the chart.',reward:'hint'},
 {type:'fossil',name:'STONE GARDEN',detail:'Fossil spirals preserve a tide that vanished ages ago.',reward:'data'},
 {type:'probe',name:'FALLEN PROBE',detail:'Its black box contains a fragment of someone else’s map.',reward:'data'},
 {type:'beacon',name:'OLD BEACON',detail:'A patient beacon repeats a bearing through the dust.',reward:'hint'}
];
export function generateSurface(seed,system,planet,extraSites=[]){
 const rnd=random(seed*1103+system.id*97+planet.id*31+7), order=[...finds];
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const sites = order.map((site, i) => ({ ...site, x: 280 + i * 300 + rnd() * 40, sampled: false, scanned: false }));
 // A buried cache only the scanner drone can uncover, tucked between two ordinary sites.
 const gap = 1 + Math.floor(rnd() * 3);
 sites.push({ ...buriedCache, x: 430 + gap * 300 + rnd() * 30, sampled: false, scanned: false, hidden: true });
 extraSites.forEach((site, i) => {
  sites.push({ ...site, x: 1760 + i * 90, sampled: false, scanned: true });
 });
 sites.sort((a, b) => a.x - b.x);
 return {
  planet,
  palette: palettes[planet.type] || palettes.rock,
  sites,
  seed: rnd() * 1000,
  terrain: createTerrain(rnd),
  dayPhase: 0.12 + rnd() * 0.5,
  clock: 0,
 };
}

const buriedCache = {
 type: 'cache',
 name: 'BURIED CACHE',
 detail: 'A sealed prospector cache: fuel cells wrapped in old foil.',
 reward: 'cache',
};

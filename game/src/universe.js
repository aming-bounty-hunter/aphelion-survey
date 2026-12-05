// Seeded star systems, discoveries and routes for the Aphelion Reach.
export function random(seed) { let n = seed >>> 0; return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296); }
const names = ['Cinderwake', 'Glass Meridian', 'The Veil', 'Hollow Crown', 'The Far Choir'];
const worlds = [
  [['Nacre','ocean',0,0,180],['Kestrel','rock',-680,-420,68],['Serein','ice',730,-530,100],['Morrow','gas',840,460,145]],
  [['Vesper','desert',0,0,165],['Aster','rock',-690,-350,82],['Pilgrim','gas',740,-450,145],['Lilt','ice',680,480,92]],
  [['Ione','ice',0,0,175],['Cairn','rock',-720,-410,76],['Tarn','ocean',690,-460,130],['Ember','lava',780,450,95]],
  [['Orison','gas',0,0,185],['Dross','lava',-700,-410,85],['Lyra','ocean',720,-480,110],['Pale','ice',720,470,90]],
  [['Origin','ruin',0,0,185],['Choir','ice',-700,-410,83],['Altar','rock',720,-440,110],['Fathom','ocean',730,470,105]]
];
export function createUniverse(seed) {
 const rand = random(seed); return names.map((name, i) => ({id:i,name, x:[155,365,590,830,1065][i], y:[430,250,410,230,385][i], visited:i===0, known:i<2, planets:worlds[i].map(([name,type,x,y,r],j)=>({id:j,name,type,x:x+(j?Math.round((rand()-.5)*100):0),y:y+(j?Math.round((rand()-.5)*100):0),r,scanned:false,sampled:false, detail:['TIDAL ARCHIVE','MINERAL TRACE','FROZEN RESERVOIR','ATMOSPHERIC HARVEST'][j]}))}));
}
export const descriptions = {ocean:'A living ocean hums beneath the cloud bands.',rock:'Ancient mineral seams catch the scanner light.',ice:'Subsurface ice can be refined into fuel.',gas:'The upper atmosphere is rich in drive fuel.',desert:'Glass dunes preserve a forgotten transmission.',lava:'A hot crust hides a lattice of rare metals.',ruin:'A signal older than the stars answers back.'};

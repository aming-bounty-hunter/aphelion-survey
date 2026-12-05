// Newtonian flight, fuel consumption, gravity and engine particles.
export function updateShip(s, keys, dt) {
 const p=s.ship, turn=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
 p.angle+=turn*2.7*dt;
 const thrust=(keys.has('KeyW')||keys.has('ArrowUp'))&&s.fuel>0;
 if(thrust){p.vx+=Math.cos(p.angle)*150*dt;p.vy+=Math.sin(p.angle)*150*dt;s.fuel=Math.max(0,s.fuel-2.6*dt);s.particles.push({x:p.x-Math.cos(p.angle)*22,y:p.y-Math.sin(p.angle)*22,vx:-Math.cos(p.angle)*(60+Math.random()*60)+(Math.random()-.5)*35,vy:-Math.sin(p.angle)*(60+Math.random()*60)+(Math.random()-.5)*35,life:.8});}
 for(const planet of s.systems[s.system].planets){const dx=planet.x-p.x,dy=planet.y-p.y,d=Math.hypot(dx,dy)||1;if(d<planet.r+350&&d>planet.r+35){const g=18000/(d*d);p.vx+=dx/d*g*dt;p.vy+=dy/d*g*dt;}}
 const speed=Math.hypot(p.vx,p.vy);if(speed>240){p.vx*=240/speed;p.vy*=240/speed;} p.vx*=Math.pow(.985,dt);p.vy*=Math.pow(.985,dt);p.x+=p.vx*dt;p.y+=p.vy*dt;
 for(const planet of s.systems[s.system].planets){const dx=p.x-planet.x,dy=p.y-planet.y,d=Math.hypot(dx,dy)||1,edge=planet.r+24;if(d<edge){const nx=dx/d,ny=dy/d;p.x=planet.x+nx*edge;p.y=planet.y+ny*edge;const inward=p.vx*nx+p.vy*ny;if(inward<0){p.vx-=inward*1.15*nx;p.vy-=inward*1.15*ny;}}}
 for(const a of s.particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt;}s.particles=s.particles.filter(a=>a.life>0).slice(-120);p.thrust=thrust;
}
export function nearestPlanet(s) { let best=null,dist=Infinity;for(const p of s.systems[s.system].planets){const d=Math.hypot(p.x-s.ship.x,p.y-s.ship.y)-p.r;if(d<dist){best=p;dist=d;}}return {planet:best,distance:dist}; }

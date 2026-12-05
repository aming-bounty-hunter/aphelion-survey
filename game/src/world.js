// Expedition state, action routing and win or stranded conditions.
import { createUniverse, random } from './universe.js';
import { updateShip, nearestPlanet } from './ship.js';
import { scan, sample } from './scan.js';
import { refuel, upgrade, jump } from './economy.js';
import { addLog, say } from './log.js';
export function createWorld(seed=1) {
 const s={seed,random:random(seed+731),systems:createUniverse(seed),system:0,ship:{x:-385,y:115,vx:28,vy:0,angle:-.12,thrust:false},camera:{x:-385,y:115},fuel:100,maxFuel:100,data:30,days:0,samples:0,scanner:0,upgrades:0,mode:'title',ring:0,scanCooldown:0,log:[],particles:[],banner:null,message:null,selected:1,elapsed:0,zeroFuelTime:0,muted:false};
 addLog(s,'SURVEY BEGINS','Lantern departs for the Aphelion Reach.','MISSION');return s;
}
export function stepWorld(s, keys, dt) {
 if(s.mode!=='flight')return;
 s.elapsed+=dt;s.days+=dt/32;updateShip(s,keys,dt);s.camera.x+=(s.ship.x-s.camera.x)*Math.min(1,dt*2.4);s.camera.y+=(s.ship.y-s.camera.y)*Math.min(1,dt*2.4);
 s.scanCooldown=Math.max(0,s.scanCooldown-dt);if(s.ring>0){s.ring+=dt*420;if(s.ring>600)s.ring=0;}
 if(s.banner)s.banner.time-=dt;if(s.message)s.message.time-=dt;
 s.zeroFuelTime=s.fuel<=0?s.zeroFuelTime+dt:0;
 if(s.days>=36 || s.zeroFuelTime>=10){s.mode='stranded';addLog(s,'EXPEDITION LOST',s.days>=36?'The mission clock ran out.':'Lantern is adrift without fuel.','MISSION');}
}
export function act(s, action, arg) {
 if(action==='scan'&&s.mode==='flight')return scan(s);
 if(action==='sample'&&s.mode==='flight')return sample(s);
 if(action==='map'&&(s.mode==='flight'||s.mode==='map')){s.mode=s.mode==='map'?'flight':'map';return;}
 if(action==='station'&&s.mode==='flight'){if(s.system===0&&Math.hypot(s.ship.x+440,s.ship.y-230)<210)s.mode='station';else say(s,'NO STATION IN RANGE','Return to the tender at Cinderwake.');return;}
 if(action==='refuel'&&s.mode==='station')return refuel(s);
 if(action==='upgrade'&&s.mode==='station')return upgrade(s);
 if(action==='jump'&&s.mode==='map')return jump(s,arg);
}
export { nearestPlanet };

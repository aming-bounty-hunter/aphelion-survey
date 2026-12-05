// Radar scans reveal worlds and survey data; surface samples unlock the origin signal.
import { addLog, say } from './log.js';
import { descriptions } from './universe.js';
import { nearestPlanet } from './ship.js';
export function scan(s) {
 if(s.scanCooldown>0) return false;
 s.scanCooldown=2.2;s.ring=0.01;let found=0;
 for(const p of s.systems[s.system].planets){if(!p.scanned && Math.hypot(p.x-s.ship.x,p.y-s.ship.y)<p.r+430+s.scanner*120){p.scanned=true;s.data+=20;found++;addLog(s,`${p.name.toUpperCase()} CHARTED`,descriptions[p.type],'SCAN');}}
 if(!found)say(s,'SCAN COMPLETE','No new signatures in range.');return true;
}
export function sample(s) {
 const {planet:p,distance}=nearestPlanet(s);
 if(!p || distance>190){say(s,'OUT OF RANGE','Approach a world to within 190 km.');return 'range';}
 if(!p.scanned){say(s,'SIGNATURE UNKNOWN','Scan this world before deploying a probe.');return 'unscanned';}
 if(p.type==='ruin' && s.samples<3){say(s,'SIGNAL INCOMPLETE','Collect three other samples before decoding the origin.');return 'locked';}
 if(p.sampled){say(s,'SAMPLE COMPLETE','This site has already been surveyed.');return 'sampled';}
 p.sampled=true;s.samples++;s.data+=35;s.days+=.5;
 if(p.type==='ice'||p.type==='gas'){s.fuel=Math.min(s.maxFuel,s.fuel+35);addLog(s,`${p.name.toUpperCase()} RESUPPLY`,'Volatiles refined. Fuel reserves increased.','SAMPLE');}
 else addLog(s,`${p.name.toUpperCase()} SAMPLED`,p.type==='ruin'?'The origin signal resolves into a map of home.':'A fragment of the old signal is secured.','SAMPLE');
 if(s.system===4 && p.id===0 && s.samples>=4){s.mode='win';addLog(s,'THE SIGNAL FOUND','The Reach remembers. Your survey will guide others home.','MISSION');return 'win';}
 if(s.system===4 && p.id===0) say(s,'SIGNAL INCOMPLETE','Collect four samples across the Reach.');
 return 'sample';
}

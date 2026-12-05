// Station services and jump-route costs.
import { addLog, say } from './log.js';
export function refuel(s) {if(s.data<15){say(s,'INSUFFICIENT DATA','A fuel transfer costs 15 data.');return false;}if(s.fuel>=s.maxFuel-1){say(s,'TANK FULL','Fuel reserves are already full.');return false;}s.data-=15;s.fuel=s.maxFuel;addLog(s,'TANKS TOPPED OFF','Station tender delivered a full fuel load.','STATION');return true;}
export function upgrade(s) {if(s.data<40){say(s,'INSUFFICIENT DATA','A tank upgrade costs 40 data.');return false;}s.data-=40;s.maxFuel+=30;s.fuel+=30;s.scanner++;s.upgrades++;addLog(s,'LANTERN UPGRADED','Tank capacity +30; scan range extended.','STATION');return true;}
export function jump(s,target) {
 if(Math.abs(target-s.system)!==1){say(s,'NO DIRECT ROUTE','Choose an adjacent system.');return false;}
 if(target>s.system && !s.systems[s.system].planets.some(p=>p.sampled)){say(s,'ROUTE UNCONFIRMED','Sample a world here to open the next route.');return false;}
 if(s.fuel<24){say(s,'INSUFFICIENT FUEL','A jump requires 24 fuel.');return false;}
 s.fuel-=24;s.days+=3;s.system=target;const sys=s.systems[target];sys.visited=true;sys.known=true;if(s.systems[target+1])s.systems[target+1].known=true;
 s.ship.x=-380;s.ship.y=120;s.ship.vx=35;s.ship.vy=0;s.ship.angle=0;s.camera.x=s.ship.x;s.camera.y=s.ship.y;s.mode='flight';addLog(s,`${sys.name.toUpperCase()} ARRIVAL`,'New signatures await the survey scanner.','JUMP');return true;
}

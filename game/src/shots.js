// Deterministic screenshot voyages use the same actions and simulation as live play.
import { act, stepWorld } from './world.js';
function fly(s,seconds,keys=[]){const held=new Set(keys);for(let i=0;i<seconds*60;i++)stepWorld(s,held,1/60);}
function scan(s){act(s,'scan');fly(s,1.05);}
export function stageShot(s,scene){s.mode='flight';scan(s);scan(s);act(s,'interact');fly(s,.6,['KeyW']);scan(s);act(s,'refine');
 if(scene==='station'){act(s,'station');return;}
 if(scene==='cover'){s.ring=240;s.ship.thrust=true;return;}
 act(s,'map');act(s,'jump',1);scan(s);scan(s);scan(s);act(s,'interact');
 if(scene==='discovery'){const c=s.systems[s.system].contacts.find(x=>x.type==='anomaly');s.ship.x=c.x;s.ship.y=c.y-70;s.camera.x=s.ship.x;s.camera.y=s.ship.y;act(s,'interact');return;}
 act(s,'map');act(s,'jump',5);scan(s);scan(s);scan(s);act(s,'map');s.selected=s.systems[s.system].edges.find(e=>e.to!==1).to;
}

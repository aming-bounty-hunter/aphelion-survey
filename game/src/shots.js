// Deterministic screenshot voyages use the same actions and simulation as live play.
import { act, stepWorld } from './world.js';
function fly(s,seconds,keys=[]){const held=new Set(keys);for(let i=0;i<seconds*60;i++)stepWorld(s,held,1/60);}
function scan(s){act(s,'scan');fly(s,1.05);}
function go(s,id){act(s,'map');act(s,'jump',id);}
export function stageShot(s,scene){s.mode='flight';scan(s);scan(s);act(s,'interact');fly(s,.6,['KeyW']);act(s,'scan');fly(s,.55);act(s,'refine');
 if(scene==='station'){act(s,'station');return;}
 if(scene==='cover'){fly(s,.35,['KeyW']);return;}
 go(s,1);scan(s);scan(s);act(s,'interact');
 if(scene==='discovery'){s.target=s.systems[s.system].contacts.find(x=>x.type==='anomaly');s.autopilot=true;fly(s,7);act(s,'scan');act(s,'interact');if(s.mode==='anomaly')act(s,'choice',1);fly(s,.5);return;}
 scan(s);go(s,5);scan(s);scan(s);scan(s);act(s,'map');s.selected=s.systems[s.system].edges.find(e=>e.to!==1&&e.to!==0).to;
}

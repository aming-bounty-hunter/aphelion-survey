// Deterministic screenshot voyages exercise the same flight, scan, sample and jump rules.
import { act, stepWorld } from './world.js';
function fly(s, seconds, keys=['KeyW']){const held=new Set(keys);for(let i=0;i<seconds*60;i++)stepWorld(s,held,1/60);}
export function stageShot(s, scene) {
 s.mode='flight';act(s,'scan');fly(s,.8);act(s,'sample');
 if(scene==='station'){act(s,'station');if(s.mode==='station')act(s,'upgrade');return;}
 if(scene==='cover')return;
 fly(s,1.5,[]);
 act(s,'map');act(s,'jump',1);fly(s,1.2);fly(s,1.1,[]);act(s,'scan');act(s,'sample');
 if(scene==='discovery')return;
 act(s,'map');act(s,'jump',2);fly(s,1.2);fly(s,1.1,[]);act(s,'scan');act(s,'sample');act(s,'map');s.selected=3;
}

// Two competing responses to an unstable signal change fuel, hull and route knowledge.
import { addLog } from './log.js';
export function resolveAnomaly(s,choice){
 const c=s.systems[s.system].contacts.find(x=>x.type==='anomaly');if(!c||c.used)return;
 c.used=true;s.days+=1;
 if(choice===1){s.hull=Math.max(0,s.hull-12);s.data+=35;s.fuel=Math.min(s.maxFuel,s.fuel+18);for(const e of s.systems[s.system].edges)s.systems[e.to].known=Math.max(2,s.systems[e.to].known);addLog(s,'FOLD DIVED','18 fuel recovered; hull -12. Adjacent routes charted.','ANOMALY');}
 else{s.data+=18;s.days+=1;addLog(s,'FOLD OBSERVED','A safe reading yields 18 data, at the cost of a day.','ANOMALY');}
 s.mode='flight';
}

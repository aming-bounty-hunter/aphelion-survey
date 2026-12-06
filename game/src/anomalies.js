// Two competing responses to an unstable signal change fuel, hull and route knowledge.
import { addLog } from './log.js';
import { anomalyProfiles } from './discoveries.js';
import { recordJournalEntry } from './journal.js';
export function resolveAnomaly(s,choice){
 const c=s.systems[s.system].contacts.find(x=>x.type==='anomaly');if(!c||c.used)return;
 c.used=true;s.days+=1;
 if(choice===1){s.hull=Math.max(0,s.hull-12);s.data+=35;s.fuel=Math.min(s.maxFuel,s.fuel+18);for(const e of s.systems[s.system].edges)s.systems[e.to].known=Math.max(2,s.systems[e.to].known);s.anomalyChoices=(s.anomalyChoices||0)+1;addLog(s,['FOLD DIVED','ENGINE TAPPED','MEMORY FOLLOWED','CURRENT CROSSED'][s.system%4],'18 fuel recovered; hull -12. Adjacent routes charted.','ANOMALY');}
 else{s.data+=18;s.days+=1;s.anomalyChoices=(s.anomalyChoices||0)+1;addLog(s,['FOLD OBSERVED','ENGINE STUDIED','MEMORY RECORDED','CURRENT CHARTED'][s.system%4],'A safe reading yields 18 data, at the cost of a day.','ANOMALY');}
 s.mode='flight';
 const profile = anomalyProfiles[s.system % anomalyProfiles.length];
 recordJournalEntry(s, 'phenomena', 'anomaly-' + profile.name, {
  title: titleCaseName(profile.name),
  subtitle: choice === 1 ? 'Entered at a cost' : 'Observed from a distance',
  detail: profile.intro + ' ' + (choice === 1 ? profile.risk : profile.safe),
  art: { kind: 'phenomenon', type: 'anomaly' },
 });
 return true;
}

function titleCaseName(name) {
 return name.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
}

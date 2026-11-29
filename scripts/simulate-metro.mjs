import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {fresh,validate} from '../src/game.js';
import {newMetro,metroTick,metroIssues} from '../src/metro.js';
const days=Number(process.argv[2]||30),s=fresh('Metro long run',undefined,0);
s.metro=newMetro(0);
const start=performance.now(),ids=s.metro.fleet.map(t=>t.id);
let snapshots=0,completed=0;
for(let day=0;day<days;day++){
 for(let i=0;i<1440;i++){
  s.minutes++;metroTick(s);
  if(i%60===0)assert.deepEqual(metroIssues(s.metro),[]);
 }
 const copy=validate(JSON.parse(JSON.stringify(s)));assert(copy,'Daily save');
 assert.deepEqual(s.metro.fleet.map(t=>t.id),ids);
 assert(s.metro.history.length<=60);
 snapshots++;
 if(day===29||day===days-1)console.log(JSON.stringify({days:day+1,elapsedMs:Math.round(performance.now()-start),
  cycles:s.metro.fleet.map(t=>t.cycles),completed:s.metro.completed,boarded:s.metro.boarded,
  npcStage:s.metro.npc?.stage,history:s.metro.history.length,issues:metroIssues(s.metro),heap:process.memoryUsage().heapUsed}));
}
console.log('PASS daily save and invariants',snapshots,'days');

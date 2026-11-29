import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {roadRoute} from '../src/transport.js';
import {setupMaritime,maritimeIssues,maritimeReport,maritimeTick} from '../src/maritime.js';

const state=fresh('QA lịch cảng',undefined,360);
state.maritime=setupMaritime(state.minutes);
const start=state.minutes;
let wait=0,maxContainers=0,maxWait=0;
for(let day=1;day<=365;day++){
 for(let i=0;i<1440;i++){
  state.minutes++;
  maritimeTick(state,roadRoute);
  const port=state.maritime;
  wait=Object.values(port.ships).some(s=>s.phase==='waiting')?wait+1:0;
  maxWait=Math.max(maxWait,wait);
  maxContainers=Math.max(maxContainers,port.containers.length);
  assert.deepEqual(maritimeIssues(port),[]);
 }
 if(day===30||day===365){
  const report=maritimeReport(state.maritime);
  assert(validate(JSON.parse(JSON.stringify(state))));
  assert(report.ledger.delivered>0&&report.ledger.exported>0&&report.ledger.fishLanded>0);
  console.log(JSON.stringify({day,minutes:state.minutes-start,maxContainers,maxWait,ledger:report.ledger,
   trips:Object.fromEntries(report.ships.map(ship=>[ship.id,ship.trip])),issues:report.issues}));
 }
}

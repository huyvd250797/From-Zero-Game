import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {newAviation,aviationIssues,aviationTick} from '../src/aviation.js';
const s=fresh('QA ALX',undefined,360);s.aviation=newAviation(s.minutes);
let delayed=0,blocked=0,maxHold=0;
for(let day=1;day<=365;day++){
 for(let minute=0;minute<1440;minute++){
  s.minutes++;aviationTick(s);
  const m=s.aviation;
  assert.equal(aviationIssues(m).length,0);
  if(m.planes.some(p=>p.delayed))delayed++;
  blocked=m.planes.some(p=>p.phase==='hold')?blocked+1:0;
  maxHold=Math.max(maxHold,blocked);
 }
 if(day===30||day===365){
  assert(validate(s));assert(s.aviation.planes.every(p=>p.cycle>day));
  console.log(JSON.stringify({day,cycles:s.aviation.planes.map(p=>p.cycle),delayed,maxHold,
   delivered:s.aviation.delivered,history:s.aviation.history.length,issues:aviationIssues(s.aviation)}));
 }
}

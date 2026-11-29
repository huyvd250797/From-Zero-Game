import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {METRO,RAIL,STATIONS,PIERS,railPose,blocksFor,layoutIssues} from '../src/metro-layout.js';
import {newMetro,metroTick,metroIssues,buyMetroTicket,enterMetro,refundMetro,metroPassengerPose,holdMetro} from '../src/metro.js';
const next=s=>{s.minutes++;metroTick(s);};
const make=(at=350)=>{const s=fresh('Metro QA',undefined,at);s.metro=newMetro(s.minutes);s.pos={...STATIONS[0].entry};return s;};
test('rail is continuous, stations have valid entrances and piers avoid roads/buildings',()=>{
 assert.equal(STATIONS.length,8);assert(PIERS.length>10);
 assert.deepEqual(layoutIssues(),[]);
 assert(Math.hypot(railPose(0).x-railPose(RAIL.length-.001).x,railPose(0).z-railPose(RAIL.length-.001).z)<.002);
 for(const p of RAIL.points)assert(p.y>=10);
 assert(blocksFor(0,10).length>=2);
});
test('fleet serves both directions, keeps IDs and returns to depot for maintenance',()=>{
 const s=make(328),ids=s.metro.fleet.map(t=>t.id),states=new Set(),history=new Set();
 for(let i=0;i<2200;i++){
  next(s);
  assert.deepEqual(metroIssues(s.metro),[]);
  for(const t of s.metro.fleet)states.add(t.phase);
  for(const e of s.metro.history)history.add(e.kind);
 }
 assert.deepEqual(s.metro.fleet.map(t=>t.id),ids);
 assert(s.metro.fleet.every(t=>t.cycles>0));
 assert(history.has('maintenance'));assert(states.has('dwelling'));assert(states.has('dispatch'));
});
test('ticket has a single ledger charge and passenger completes station walk, ride, exit and reload',()=>{
 let s=make(),cash=s.cash;
 assert(buyMetroTicket(s,STATIONS[0].id,STATIONS[7].id));
 const fare=s.metro.ticket.fare;
 assert(!buyMetroTicket(s,STATIONS[0].id,STATIONS[7].id));
 assert.equal(s.cash,cash-fare);assert(enterMetro(s));assert(!enterMetro(s));
 const seen=new Set();
 for(let i=0;i<1100&&s.metro.journey;i++){
  next(s);
  const j=s.metro.journey;
  if(j){
   seen.add(j.stage);const q=metroPassengerPose(s);assert(Number.isFinite(q.y));
   const copy=validate(JSON.parse(JSON.stringify(s)));assert(copy,'Save '+j.stage);s=copy;
  }
  assert.deepEqual(metroIssues(s.metro),[]);
 }
 assert.equal(s.metro.journey,null);assert.equal(s.cash,cash-fare);
 assert.deepEqual(s.pos,STATIONS[7].entry);assert(seen.has('aboard'));
});
test('missing funds, duplicate refunds, service hold and old saves preserve state',()=>{
 const s=make();s.cash=1;assert(!buyMetroTicket(s,STATIONS[0].id,STATIONS[1].id));
 s.cash=500000;assert(buyMetroTicket(s,STATIONS[0].id,STATIONS[1].id));assert(refundMetro(s));assert(!refundMetro(s));
 assert.equal(s.cash,500000);assert(holdMetro(s,3));assert(!holdMetro(s,3));
 for(let i=0;i<5;i++)next(s);
 assert.equal(s.metro.incident,null);assert.deepEqual(metroIssues(s.metro),[]);
 assert(validate(fresh('Old save')));
 const bad=structuredClone(s);bad.metro.fleet[1].id=bad.metro.fleet[0].id;assert(!validate(bad));
});
test('explicit rail height separates elevated passengers from road actors and static piers remain real obstacles',async()=>{
 const {footprintGap,sweptClearance}=await import('../src/traffic-clearance.js');
 const {pedestrianAhead}=await import('../src/navigation-recovery.js');
 const {staticCollisionProps}=await import('../src/collision.js');
 const car={key:'road',id:'VEH_CAR',pos:{x:148,z:35},yaw:0,speed:4};
 const passenger={key:'metro',kind:'pedestrian',pos:{x:148,y:11,z:36,layer:'rail'},speed:0};
 assert.equal(footprintGap(car,passenger),Infinity);
 assert.equal(pedestrianAhead(car,passenger),false);
 assert(sweptClearance(car,{...car,pos:{x:148,z:38}},passenger));
 assert.equal(staticCollisionProps().filter(p=>p.key.startsWith('metro-pier:')).length,PIERS.length);
});
test('fractional world clock advances rail between minutes and reload preserves the same place',()=>{
 let s=make(400);
 metroTick(s,400.5);
 assert.equal(s.minutes,400);
 assert.equal(s.metro.second,400*60+30);
 const pose=metroPassengerPose(s);
 const restored=validate(JSON.parse(JSON.stringify(s)));assert(restored);
 assert.deepEqual(restored.metro,JSON.parse(JSON.stringify(s.metro)));
 metroTick(restored,400.25);
 assert.equal(restored.metro.second,400*60+30);
});
test('existing resident makes a return journey with the same identity and bounded monetary budget',async()=>{
 const {metroCitizen}=await import('../src/metro.js');
 const s=make(399),stages=new Set();
 for(let i=0;i<3100;i++){
  next(s);
  if(s.metro.npc){
   assert(Number.isFinite(s.metro.npc.pos.x)&&Number.isFinite(s.metro.npc.pos.z));
   stages.add(s.metro.npc.journey?.stage||s.metro.npc.stage);
  }
 }
 assert(metroCitizen());
 for(const stage of ['from-home','waiting','aboard','working','home'])assert(stages.has(stage),stage);
 assert.equal(s.metro.npc.id,metroCitizen().id);
 assert(s.metro.completed>=2);
 const {residentEconomy}=await import('../src/regional-population.js');
 assert.equal(s.metro.npc.cash,residentEconomy(metroCitizen(),s.minutes).cash-s.metro.npc.transportSpent);
});
test('Metro to ALX leaves owned bicycle at origin and allows the existing flight booking entry point',async()=>{
 const {newAviation,bookFlight}=await import('../src/aviation.js');
 const s=make(350);s.bikeDue=s.minutes+129600;s.bike=true;s.transport.bikePos={...s.pos};s.cash=900000;
 const parked=structuredClone(s.transport);
 assert(buyMetroTicket(s,STATIONS[0].id,STATIONS[7].id));assert(enterMetro(s));
 for(let i=0;i<1100&&s.metro.journey;i++)next(s);
 assert.equal(s.metro.journey,null);assert.deepEqual(s.pos,STATIONS[7].entry);
 assert.deepEqual(s.transport,parked);
 s.aviation=newAviation(s.minutes);
 assert(bookFlight(s));assert(s.aviation.booking);assert(validate(s));
});
test('a resident starts each new day from the original station and keeps fare spending across days',()=>{
 const s=make(399);
 let prior=0,days=0,lastDay=-1;
 for(let i=0;i<3100;i++){
  next(s);
  const n=s.metro.npc;if(!n)continue;
  assert.equal([s.metro.npc,...s.metro.npcs||[]].filter(Boolean).reduce((sum,p)=>sum+(p.transportSpent||0),0),s.metro.paid-s.metro.refunds);prior=n.transportSpent||0;
  if(n.journey&&n.day!==lastDay){
   const a=n.journey.accessOrigin,b=STATIONS.find(p=>p.id===n.journey.origin).entry;
   assert(Math.hypot(a.x-b.x,a.z-b.z)<3);lastDay=n.day;days++;
  }
  assert.deepEqual(metroIssues(s.metro),[]);
 }
 assert(days>=2);
 assert(s.metro.completed>=4);
});
test('every intermediate passenger transition survives a save at one-second world-clock resolution',()=>{
 let s=make(350);
 assert(buyMetroTicket(s,STATIONS[0].id,STATIONS[1].id));assert(enterMetro(s));
 const stages=new Set();
 const started=s.minutes*60;
 for(let second=started;second<started+30000&&s.metro.journey;second++){
  s.minutes=Math.floor(second/60);metroTick(s,second/60);
  const stage=s.metro.journey?.stage;
  if(stage&&!stages.has(stage)){
   stages.add(stage);
   const before=metroPassengerPose(s),copy=validate(JSON.parse(JSON.stringify(s)));
   assert(copy,'Reload '+stage);
   assert.deepEqual(metroPassengerPose(copy),before);
   s=copy;
  }
 }
 for(const stage of ['entering','waiting','boarding','aboard','alighting','exiting'])assert(stages.has(stage),stage);
 assert.equal(s.metro.journey,null);
 assert.deepEqual(s.pos,STATIONS[1].entry);
});

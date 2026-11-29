import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {advanceTime} from '../src/life.js';
import {ALX,DESTINATION,groundRoutes,AIRCRAFT} from '../src/airport-layout.js';
import {newAviation,bookFlight,checkIn,cancelBooking,aviationTick,aircraftPose,passengerPose,aviationIssues,aviationResident} from '../src/aviation.js';
const start=()=>{const s=fresh('ALX',undefined,420);s.aviation=newAviation(s.minutes);s.pos={x:ALX.x,z:ALX.z};s.cash=2e6;return s;};
const next=s=>{s.minutes++;aviationTick(s);};
const reload=s=>{const k=validate(JSON.parse(JSON.stringify(s)));assert(k);return k;};

test('airport round trip keeps one charge, all floors, aircraft and baggage after repeated reload',()=>{
 let s=start();const cost=DESTINATION.fare+35000;
 assert(bookFlight(s));assert(!bookFlight(s));assert.equal(s.cash,2e6-cost);assert(checkIn(s));
 const seen=new Set(),floors=new Set(),states=new Set();
 for(let i=0;i<435;i++){
  next(s);
  const p=s.aviation.planes[0],j=s.aviation.journey,q=passengerPose(s);
  if(q?.floor)floors.add(q.floor);
  if(!seen.has(p.phase)){s=reload(s);seen.add(p.phase);}
  if(j)states.add(j.stage);
  assert.deepEqual(aviationIssues(s.aviation),[]);
 }
 for(const phase of ['taxiOut','takeoff','climb','offworld','approach','landing','taxiIn'])assert(seen.has(phase));
 assert.deepEqual([...floors].sort(),[1,2,3,4]);assert(states.has('exit'));
 assert.deepEqual(s.pos,{x:ALX.x,z:ALX.z});assert.equal(s.aviation.lastBag.where,'claimed');assert.equal(s.cash,2e6-cost);
});
test('expired bookings cannot enter a later flight and refund exactly once',()=>{
 const s=start();assert(bookFlight(s));advanceTime(s,44);assert(s.aviation.booking.expired);
 assert(!checkIn(s));assert(cancelBooking(s));assert(!cancelBooking(s));assert.equal(s.cash,2e6);
});
test('runway ownership remains exclusive and all four aircraft and cargo progress off-camera',()=>{
 const s=start();let handoff=false;const names=new Set();
 for(let i=0;i<3500;i++){
  next(s);
  const m=s.aviation;
  assert.deepEqual(aviationIssues(m),[]);
  if(m.cargo?.where==='truck'&&!handoff){reload(s);handoff=true;}
  const n=aviationResident(m);if(n)names.add(n.id);
 }
 assert(handoff&&s.aviation.delivered>0);assert(s.aviation.planes.every(p=>p.cycle>2));assert.equal(names.size,1);
 assert.equal(s.aviation.planes.length,AIRCRAFT.length);
});
test('physical phase endpoints meet and airfield position has real altitude',()=>{
 for(let i=0;i<4;i++){
  const p=groundRoutes(i);
  for(const [a,b] of [['taxiOut','takeoff'],['takeoff','climb'],['climb','approach'],['approach','landing'],['landing','taxiIn']])
   assert.deepEqual(p[a].at(-1),p[b][0]);
 }
 const s=start();for(let i=0;i<90;i++)next(s);
 const q=aircraftPose(s.aviation.planes[0],s.aviation);
 assert(Number.isFinite(q.y)&&q.y>20);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {BEACHES,tide,flag,waterMode,seaDepth,coastalSound} from '../src/coastal-water.js';
import {coastalMovement,performCoastal} from '../src/coastal-life.js';
import {coastline,regionalPlace} from '../src/regional-world.js';
import {fresh,validate} from '../src/game.js';
import {moveSwept} from '../src/navigation.js';
import {regionalRoster,regionalResident} from '../src/regional-population.js';
const z=BEACHES[0].z,bank=coastline(z),w={rain:0,wind:.13,storm:0};
const land=(p,dx,dz)=>moveSwept(p,dx,dz,true,'walk');

test('coastal tide changes depth, vehicle sweep rejects sea and ambience fades out inland',()=>{
 assert.notEqual(tide(780),tide(180));
 assert.equal(flag({storm:.7}),'red');
 assert(coastalSound({x:bank,z},.5)>coastalSound({x:bank-65,z},.5));
 const p={x:bank-6,z};
 moveSwept(p,35,0,false,'VEH_CAR',true);
 assert(seaDepth(p.x,p.z,180)<=0);
});
test('player can wade, swim, save at sea and return to dry land on foot',()=>{
 const s=fresh('QA',undefined,510);s.pos={x:bank-3,z};
 const states=new Set();
 for(let i=0;i<90;i++){coastalMovement(s,.21,0,1/60,w,land);states.add(waterMode(s.pos,s.minutes,s.energy));}
 assert(states.has('wade')&&states.has('swim'));
 assert(validate(JSON.parse(JSON.stringify(s))));
 for(let i=0;i<180;i++)coastalMovement(s,-.24,0,1/60,w,land);
 assert.equal(waterMode(s.pos,s.minutes,s.energy),'walk');
 assert(validate(s));
});
test('fishing consumes bait and sale credits the existing finance ledger',()=>{
 const beach=BEACHES[1],site=regionalPlace(beach.id),s=fresh('QA',undefined,620);
 s.pos={x:site.door[0],z:site.door[1]};s.cash=600000;
 assert(performCoastal(s,beach.id,'rod',w));assert(performCoastal(s,beach.id,'bait',w));
 for(let i=0;i<3;i++)assert(performCoastal(s,beach.id,'fish',w));
 assert.equal(s.coastal.bait,0);assert((s.inventory.ITM_FISH||0)>0);
 const cash=s.cash;assert(performCoastal(s,beach.id,'sell',w));assert.equal(s.cash,cash+32000);
 assert(validate(s));
});
test('distress return proceeds across simulated frames and restores dry position',()=>{
 const s=fresh('QA',undefined,630);s.pos={x:bank+7,z};s.energy=1;
 const x=s.pos.x;
 for(let i=0;i<1500&&!s.coastal?.rescues;i++)coastalMovement(s,0,0,1/60,w,land);
 assert(s.pos.x<x-5);assert.equal(s.coastal.rescues,1);assert(validate(s));
});

test('a regional resident uses their own vehicle and visits the beach before returning home',()=>{
 const person=regionalRoster().find(n=>n.id==='RES_REG_1092');
 const day=2*1440,states=new Set();
 for(let minute=400;minute<1200;minute+=3){
  const row=regionalResident(person,day+minute);
  states.add(row.status);
  if(row.status==='Đi biển'||row.status==='Về nhà')assert.equal(row.vehicleId,person.vehicle);
 }
 for(const status of ['Ở nhà','Đi biển','Dạo bãi biển','Tắm biển','Về nhà'])assert(states.has(status),status);
});

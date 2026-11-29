import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {advanceTime} from '../src/life.js';
import {roadRoute} from '../src/transport.js';
import {beachAt} from '../src/coastal-water.js';
import {PORTS,paths,vesselSpecs,FARE,sweptHull,BOAT_PRICE} from '../src/maritime-chart.js';
import {routeDepthPasses} from '../src/maritime-route.js';
import {maritimeResident} from '../src/maritime-residents.js';
import {setupMaritime,maritimeTick,maritimeIssues,buyFerryTicket,boardFerry,buyBoat,boardBoat,landBoat,
 requestMarineRescue,movePersonalBoat,buyLandedFish} from '../src/maritime.js';

const game=(at=360)=>{const s=fresh('Cảng QA',undefined,at);s.maritime=setupMaritime(at);return s;};
const tick=s=>{s.minutes++;maritimeTick(s,roadRoute);};
function until(s,check,max=600){
 for(let i=0;i<max;i++){
  if(check())return;
  tick(s);
 }
 assert(check(),'Không đạt trạng thái trong thời gian mô phỏng');
}
const shore=(s,k)=>{s.pos={...PORTS[k].shore};};
test('routes check swept hull and preserve beaches, island and shallow-water exclusion at multiple tides',()=>{
 for(const key of Object.keys(paths))for(const at of [0,250,560,980]){
  const k=key.endsWith('bound')?'cargo':key.startsWith('fish')?'fish':'ferry';
  assert.equal(routeDepthPasses(key,k,at,k==='cargo'),null,key+' '+at);
 }
 assert(beachAt(651,32));
 assert(!sweptHull(PORTS.mainland.water,{x:635,z:32},-Math.PI/2,560,vesselSpecs.cargo));
 assert(!sweptHull(PORTS.island.water,{x:721,z:245},Math.PI/2,560,vesselSpecs.ferry));
});
test('cargo unloads and exports through distinct cargo, crane, yard, truck and warehouse states',()=>{
 const s=game();let seen=new Set(),craneSave=false,truckSave=false;
 const id=s.maritime.ships.cargo.id;
 for(let i=0;i<510;i++){
  tick(s);
  for(const c of s.maritime.containers)seen.add(c.where);
  if(s.maritime.crane&&!craneSave){assert(validate(JSON.parse(JSON.stringify(s))));craneSave=true;}
  if(s.maritime.truck.load&&!truckSave){assert(validate(JSON.parse(JSON.stringify(s))));truckSave=true;}
  assert.deepEqual(maritimeIssues(s.maritime),[]);
 }
 assert(craneSave&&truckSave);
 for(const place of ['ship','crane','yard','truck','warehouse'])assert(seen.has(place),place);
 assert(s.maritime.delivered>0&&s.maritime.exported>0);
 assert.equal(s.maritime.ships.cargo.id,id);
 assert(s.maritime.ships.cargo.trip>3);
});
test('ferry round trip charges once and restores during boarding, voyage and disembarkation',()=>{
 let s=game();
 shore(s,'mainland');const initial=s.cash;
 assert(buyFerryTicket(s,'mainland',true));assert(!buyFerryTicket(s,'mainland'));
 assert.equal(s.cash,initial-2*FARE);
 assert(boardFerry(s,'mainland'));tick(s);assert(s.pos.x>PORTS.mainland.shore.x);
 s=validate(JSON.parse(JSON.stringify(s)));assert(s);
 until(s,()=>s.maritime.ships.ferry.phase==='sailing');
 s=validate(JSON.parse(JSON.stringify(s)));assert(s);
 until(s,()=>!s.maritime.passenger);assert.deepEqual(s.pos,PORTS.island.shore);
 assert.equal(s.maritime.ticket.legs,1);
 assert(boardFerry(s,'island'));
 until(s,()=>!s.maritime.passenger);
 assert.deepEqual(s.pos,PORTS.mainland.shore);
 assert.equal(s.maritime.ticket,null);assert.equal(s.cash,initial-2*FARE);
});
test('existing regional resident walks, queues, visits island and returns using same identity',()=>{
 const s=game(420),stages=new Set(),ids=new Set();
 for(let i=0;i<450;i++){
  tick(s);
  const n=maritimeResident(s.maritime);
  if(n){ids.add(n.id);stages.add(n.status);}
 }
 for(const status of ['Đi bộ tới nhà ga','Chờ phà','Lên phà','Đi phà An Hải','Xuống phà','Thăm đảo Bình Minh','Từ bến phà về nhà'])assert(stages.has(status),status);
 assert.equal(ids.size,1);assert.equal(s.maritime.npcTrip,null);
});
test('owned boat fuel, boarding and assistance survive save roundtrip',()=>{
 let s=game();s.cash=BOAT_PRICE*2;shore(s,'marina');
 assert(buyBoat(s));assert(!buyBoat(s));
 assert(boardBoat(s));advanceTime(s,8);
 const vessel=s.maritime.ships.personal;assert.equal(vessel.phase,'manual');
 const id=vessel.id;
 assert(movePersonalBoat(s,{x:0,z:-1},.4));assert(vessel.fuel<100);
 s=validate(JSON.parse(JSON.stringify(s)));assert(s);
 assert.equal(s.maritime.ships.personal.id,id);
 s.maritime.ships.personal.fuel=0;
 assert(requestMarineRescue(s));
 until(s,()=>!s.maritime.rescue);assert.equal(s.maritime.rescues,1);
 assert(s.maritime.ships.personal.fuel>0);
 assert(landBoat(s));until(s,()=>!s.maritime.passenger);
 assert.deepEqual(s.pos,PORTS.marina.shore);
 assert(validate(s));
});
test('fish must be landed before an inventory purchase; duplicate yard slots invalidate save',()=>{
 const s=game();shore(s,'fish');
 assert(!buyLandedFish(s));
 until(s,()=>s.maritime.sold>0);
 assert(buyLandedFish(s));assert.equal(s.inventory.ITM_FISH,1);
 assert(validate(s));
 s.maritime.containers.push({...s.maritime.containers[0]});
 assert.equal(validate(s),null);
});

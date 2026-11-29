import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD,CORE_SIZE,portals,regionalDistricts,regionalPlaces,regionalRoads,groundHeight,terrainHeight,worldPlan,inCore} from '../src/regional-world.js';
import {regionalChunksAround,regionalChunkCount} from '../src/regional-terrain.js';
import {regionalResident,regionalRoster,residentEconomy} from '../src/regional-population.js';
import {fresh,validate} from '../src/game.js';
import {districts,sites,spawn,walkable} from '../src/world.js';
import {moveSwept,planRoute,segmentClear,advanceRoute} from '../src/navigation.js';
import {roadRoute,refuel} from '../src/transport.js';
import {makeChunk} from '../src/renderer.js';
import {drawVehicle} from '../src/vehicle-visual.js';
import {Mesh} from '../src/renderer.js';

test('world atlas preserves An Lạc and covers 9× the area with bounded independent chunks',()=>{
 assert.equal((WORLD.span/CORE_SIZE)**2,9);
 assert.equal(regionalDistricts.length,40);
 assert(districts.length+regionalDistricts.length<=60);
 assert(sites.every(p=>inCore(p.x,p.z)));
 assert.equal(groundHeight(spawn.x,spawn.z),0);
 assert(worldPlan.airport&&worldPlan.seaport&&worldPlan.metro.length===2);
 assert.equal(regionalChunkCount,1152);
 const active=regionalChunksAround({x:-290,z:-250,zoom:2},640,440,10);
 assert(active.length>0&&active.length<regionalChunkCount/4);
 assert(active.every(c=>c.regional&&!inCore(c.x,c.z)));
});

test('external terrain joins generated chunks and blocks water while bridges carry traffic',()=>{
 const chunk=(x,z)=>regionalChunksAround({x,z,zoom:3},540,440,20).find(c=>c.x===x&&c.z===z);
 const a=chunk(-256,-256),b=chunk(-224,-256);
 assert(a&&b);
 const elevations=(c,x)=>{
  const v=makeChunk(c,false),out=new Set();
  for(let i=0;i<6*8*8*6;i+=6)if(v[i]===x)out.add(v[i+1]+':'+v[i+2]);
  return [...out].sort();
 };
 assert.deepEqual(elevations(a,-224),elevations(b,-224));
 assert(terrainHeight(-256,-256)>25);
 assert(!walkable(750,500));
 const bridge=regionalRoads.find(r=>r.bridge);
 const x=bridge.a.x,z=(bridge.a.z+bridge.b.z)/2;
 assert(groundHeight(x,z)>terrainHeight(x,z));
 assert(segmentClear(bridge.a,bridge.b));
 const flat=new Mesh(),slope=new Mesh();
 drawVehicle(flat,{id:'VEH_CAR',pos:{x:80,z:80}},0);
 drawVehicle(slope,{id:'VEH_CAR',pos:{x,z}},0);
 assert(Math.min(...slope.v.filter((_,i)=>i%6===1))>Math.min(...flat.v.filter((_,i)=>i%6===1)));
});

test('all four gates are physically traversable and normal navigation returns from a far regional site',()=>{
 for(const p of portals){
  const start={...p.city},actual=moveSwept(start,p.outer.x-start.x,p.outer.z-start.z,false,'VEH_CIVIC',true);
  assert(actual>47,p.id);
  assert(Math.hypot(start.x-p.outer.x,start.z-p.outer.z)<.01,p.id);
 }
 const site=regionalPlaces.find(p=>p.district==='REG_7_3'&&p.kind==='service');
 const point={x:site.door[0],z:site.door[1]};
 for(const planner of [(a,b)=>roadRoute(a,b,'VEH_CIVIC'),planRoute]){
  const outward=planner(spawn,point),back=planner(point,spawn);
  assert(outward?.path.length>4&&back?.path.length>4);
  const start={...spawn},path=outward.path.slice();
  assert(!advanceRoute(start,path,2000,planner===planRoute?'walk':'VEH_CIVIC').blocked);
  assert.deepEqual(start,point);
 }
});

test('legacy in-city and new regional saves validate, with real regional fuel transactions',()=>{
 const old=fresh(),base=validate(old);
 assert.deepEqual(validate(JSON.parse(JSON.stringify(old))),base);
 const site=regionalPlaces.find(p=>p.kind==='service'),pos={x:site.door[0],z:site.door[1]};
 const s=fresh('Minh',undefined,570);
 s.cash=10000000;s.pos=pos;
 s.transport.vehicles.push({id:'VEH_CAR',pos:{...pos},fuel:1,distance:104,yaw:0,due:9000});
 const copy=validate(s);
 assert.deepEqual(copy.pos,pos);
 assert(refuel(copy,'VEH_CAR'));assert(copy.cash<s.cash);assert(copy.transport.vehicles[0].fuel>1);
 assert(validate(copy));
});

test('regional identity, journey progress and daily income survive sampling far from loaded chunks',()=>{
 const roster=regionalRoster();
 assert.equal(roster.length,303);
 assert.equal(new Set(roster.map(p=>p.id)).size,roster.length);
 const person=roster.find(p=>p.vehicle&&p.work.id==='office'),start=person.shift+.01;
 const a=regionalResident(person,start),b=regionalResident(person,start+.1);
 assert(!a.inside&&!b.inside);assert.notDeepEqual(a.pos,b.pos);
 for(const day of [30,365]){
  const value=regionalResident(person,day*1440+start);
  assert.equal(value.id,person.id);
  assert(Math.hypot(value.pos.x-a.pos.x,value.pos.z-a.pos.z)<1e-6);
  assert.equal(value.earned,residentEconomy(person,day*1440+start).earned);
 }
});

test('pedestrians can cross above the motorway and do not collide with cars below',async()=>{
 const {pedestrianPortals,pedestrianHeight,regionalLaneGraph}=await import('../src/regional-world.js');
 const {footprintGap,clearMovement}=await import('../src/traffic-clearance.js');
 const {firstCollision}=await import('../src/collision.js');
 const p=pedestrianPortals[0],point={x:p.city.x,z:5};
 assert(pedestrianHeight(point.x,point.z)>4);
 const foot={id:'pedestrian',kind:'pedestrian',pos:point};
 const car={id:'VEH_CAR',pos:{...point},yaw:Math.PI/2};
 assert.equal(footprintGap(foot,car),Infinity);
 assert(clearMovement(car,{...car,pos:{x:point.x+.3,z:point.z}},[foot]));
 assert.equal(firstCollision({x:point.x-.2,z:point.z},{x:point.x+.2,z:point.z},'VEH_CAR',Math.PI/2,[foot]),null);
 const lanes=regionalLaneGraph();
 assert.equal(lanes.length,regionalRoads.reduce((sum,r)=>sum+r.lanes,0));
 assert.equal(new Set(lanes.map(l=>l.id)).size,lanes.length);
});

test('regional assistance can dispatch and keep a return trip in the save',async()=>{
 const {requestEmergency,emergencyActor,receiveEmergency,returningServiceActors}=await import('../src/city-services.js');
 const {advanceTime}=await import('../src/life.js');
 const {POLICE_REASONS}=await import('../src/police-state.js');
 const s=fresh('Minh',undefined,620),site=regionalPlaces.find(p=>p.unit==='police');
 s.pos={x:site.door[0]+1,z:site.door[1]};
 assert(requestEmergency(s,'police',Object.keys(POLICE_REASONS)[0]));
 assert(validate(s));
 advanceTime(s,s.cityServices.dispatch.arrive-s.minutes);
 assert(receiveEmergency(s,[emergencyActor(s)]));
 const route=s.cityServices.returning.police;
 assert(returningServiceActors(s).length===1);
 assert(validate(s));
 advanceTime(s,route.arrive-s.minutes);
 assert(returningServiceActors(s).length===0);
 assert(validate(s));
});

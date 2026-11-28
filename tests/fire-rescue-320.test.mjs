import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';import {places,walkable} from '../src/world.js';import {advanceTime,isOpen} from '../src/life.js';import {FIRE_STATION,FIRE_ORIGIN,FIRE_SITES,createFireIncident,fireIntensity,fireTick,fireShift} from '../src/fire-state.js';import {fireRoster,evacuateFireResidents,drawFireScene} from '../src/fire-rescue.js';import {requestEmergency,emergencyActor,beginFireResponse,cancelEmergency,receiveEmergency} from '../src/city-services.js';import {segmentClear,distance} from '../src/navigation.js';import {Mesh} from '../src/renderer.js';import {drawVehicle} from '../src/vehicle-visual.js';import {drawArchitecture} from '../src/city-architecture.js';import {mediaScene} from '../src/media-audio.js';import {audioPrefs} from '../src/audio.js';
const active=(site='shop',kind='fire',drill=false)=>{const s=fresh();assert(createFireIncident(s.cityServices,s.minutes,site,kind,drill));return s;};
test('PCCC station reuses existing footprint and is navigable at all hours',()=>{const p=places.find(p=>p.id===FIRE_STATION);assert(p.fireStation);assert.deepEqual(p.door,[FIRE_ORIGIN.x,FIRE_ORIGIN.z]);assert(walkable(...p.door));assert(isOpen(p.id,0));assert(isOpen(p.id,1439));assert.equal(fireShift(840),'14:00–22:00');const m=new Mesh();drawArchitecture(m,p,false);assert(m.v.length>0);assert(m.v.every(Number.isFinite));});
test('old saves with no fire extension survive; malformed fire state is rejected',()=>{const s=fresh();delete s.cityServices.fire;assert(validate(s));const t=active();t.cityServices.fire.active.damage=101;assert.equal(validate(t),null);const u=active();assert(requestEmergency(u,'fire',1));u.cityServices.dispatch.fireId=2;assert.equal(validate(u),null);const v=active();assert(requestEmergency(v,'fire',1));v.cityServices.dispatch.target.x++;assert.equal(validate(v),null);});
test('all four fire sites route from station to correct entrance with truck; no duplicate dispatch',()=>{for(const id of FIRE_SITES){const s=active(id);assert(!requestEmergency(s,'fire',99));assert(requestEmergency(s,'fire',1));assert(!requestEmergency(s,'fire',1));const d=s.cityServices.dispatch,p=places.find(x=>x.id===id);assert.deepEqual(d.origin,FIRE_ORIGIN);assert.deepEqual(d.target,{x:p.door[0],z:p.door[1]});assert(d.path.every((v,i)=>segmentClear(i?d.path[i-1]:d.origin,v)));const a=emergencyActor(s,(d.start+d.arrive)/2);assert.equal(a.id,'VEH_TRUCK');assert.equal(a.service,'fire');assert(a.priority);assert(validate(s));}});
test('actual arrival starts suppression; time resolves incident and persists bounded history',()=>{const s=active(),cash=s.cash;assert(requestEmergency(s,'fire',1));const d=s.cityServices.dispatch;assert(!beginFireResponse(s,[emergencyActor(s)]));advanceTime(s,d.arrive-s.minutes);assert(!beginFireResponse(s,[]));assert(!receiveEmergency(s));assert(beginFireResponse(s,[emergencyActor(s)]));assert(!beginFireResponse(s,[emergencyActor(s)]));assert(!cancelEmergency(s));assert.equal(fireRoster(s).status,'Đang cứu hộ');assert(validate(s));const intensity=fireIntensity(s.cityServices.fire.active,s.minutes);advanceTime(s,6);assert(fireIntensity(s.cityServices.fire.active,s.minutes)<intensity);advanceTime(s,6);assert.equal(s.cityServices.fire.active,null);assert.equal(s.cityServices.dispatch,null);assert.equal(s.cityServices.fire.history[0].status,'resolved');assert.equal(s.cash,cash);assert(validate(s));});
test('rescue without fire, drill damage zero, cancellation and background resolution',()=>{const s=active('shop','rescue',true);assert.equal(fireIntensity(s.cityServices.fire.active,s.minutes),0);assert(requestEmergency(s,'fire',1));assert(cancelEmergency(s));assert.equal(s.cityServices.fire.active.status,'reported');assert(validate(s));advanceTime(s,90);assert.equal(s.cityServices.fire.history[0].status,'background');assert.equal(s.cityServices.fire.history[0].damage,0);assert(validate(s));});
test('deterministic scheduled incident, damage progression, bounded history',()=>{const s=fresh();s.minutes=4920;fireTick(s);assert(s.cityServices.fire.active);const a=s.cityServices.fire.active;s.minutes+=5;fireTick(s);assert.equal(a.damage,2);s.minutes=a.at+90;fireTick(s);assert.equal(s.cityServices.fire.active,null);assert.equal(s.cityServices.fire.history[0].status,'background');for(let i=0;i<65;i++){const r=createFireIncident(s.cityServices,s.minutes,'shop','fire',true);assert(r);s.minutes+=90;fireTick(s);}assert.equal(s.cityServices.fire.history.length,60);});
test('fire visual effect finite, offscreen skipped, mobile triangle budget lower',()=>{const s=active(),r={project:()=>({x:50,y:50}),width:200,height:200,quality:2};const m=new Mesh(),n=new Mesh();const count=drawFireScene(m,r,s,1);assert(count>0);assert(m.v.every(Number.isFinite));assert(drawFireScene(n,{...r,mobileBudget:{}},s,1)<count);assert.equal(drawFireScene(new Mesh(),{...r,project:()=>({x:10000,y:10000})},s,1),0);});
test('evacuation is bounded to nearby pedestrians and avoids solids',()=>{const s=active();const b=places.find(p=>p.id==='shop'),pos={x:b.door[0],z:b.door[1]},row={id:'a',pos,vehicleId:null};const rows=[row,{...row,id:'b',vehicleId:'VEH_CAR'},{...row,id:'c',pos:{x:300,z:300}}];const out=evacuateFireResidents(rows,s,s.minutes+3);assert.equal(out[1],rows[1]);assert.equal(out[2],rows[2]);assert(out[0].status.includes('sơ tán')||out[0].status.includes('an toàn'));assert(walkable(out[0].pos.x,out[0].pos.z));assert(segmentClear(pos,out[0].pos));assert.deepEqual(row.pos,pos);});
test('fire truck equipment distinct from tow geometry and priority siren respects mute',()=>{const v={id:'VEH_TRUCK',pos:{x:0,z:0},color:'#c52d2f',service:'fire',priority:true};const a=new Mesh(),b=new Mesh(),c=new Mesh();drawVehicle(a,v,0,{lod:1},false,true,0);drawVehicle(b,{...v,service:'tow'},0,{lod:1},false,true,0);drawVehicle(c,v,0,{lod:1},false,true,.3);assert(a.v.every(Number.isFinite));assert.notDeepEqual(a.v,b.v);assert.notDeepEqual(a.v,c.v);const scene={scene:'world',pos:{x:1,z:0},traffic:[v]};assert.equal(mediaScene(scene,audioPrefs({})),'siren');assert.notEqual(mediaScene(scene,audioPrefs({horn:0})),'siren');});

const visualRenderer = (overrides = {}) => ({
  project: () => ({x:50,y:50}), width:200, height:200, quality:2, isThree:true, ...overrides
});
function responseAt(site, kind) {
  const state = active(site, kind, true);
  assert(requestEmergency(state, 'fire', 1));
  advanceTime(state, state.cityServices.dispatch.arrive - state.minutes);
  assert(beginFireResponse(state, [emergencyActor(state)]));
  return state;
}

test('Three fire particles animate, follow wind, and stay within the lower mobile budget', () => {
  const s = active('warehouse');
  const calm = visualRenderer({weather:{wind:0}});
  const windy = visualRenderer({weather:{wind:.8}});
  const mobile = visualRenderer({mobileBudget:{}});
  for (const r of [calm, windy, mobile]) assert.equal(drawFireScene(new Mesh(), r, s, 2.45), 0);
  const smoke = r => r.incidentFrame.particles.filter(p => p.kind === 1);
  assert(smoke(calm).length > smoke(mobile).length);
  assert(smoke(windy).every((p,i) => p.x > smoke(calm)[i].x));
  assert(calm.incidentFrame.particles.every(p => Object.values(p).every(Number.isFinite)));
  const frozen = smoke(calm);
  drawFireScene(new Mesh(), calm, s, 2.55);
  assert.notDeepEqual(smoke(calm), frozen);
  s.cityServices.fire.active = null;
  assert.equal(drawFireScene(new Mesh(), calm, s, 2.55), 0);
  assert.equal(calm.incidentFrame, null);
});

test('all four incident sites place two firefighters on walkable ground and generate bounded water jets', () => {
  for (const site of FIRE_SITES) {
    const state = responseAt(site, 'fire');
    const renderer = visualRenderer();
    const mesh = new Mesh();
    assert(drawFireScene(mesh, renderer, state, .2) > 0);
    const {crew, lines, particles} = renderer.incidentFrame;
    assert.equal(crew.length, 2);
    assert(crew.every(({x,z}) => walkable(x,z)));
    assert.equal(lines.length, crew.length);
    assert(lines.every(line => line.to[1] > line.from[1]));
    assert(particles.some(p => p.kind === 3));
    assert(particles.length <= 160);
    assert(mesh.v.every(Number.isFinite));
  }
});

test('rescue-only response renders crew without flames, smoke or spray', () => {
  const state = responseAt('shop', 'rescue');
  const renderer = visualRenderer();
  assert(drawFireScene(new Mesh(), renderer, state, 0) > 0);
  assert.equal(renderer.incidentFrame.crew.length, 2);
  assert.equal(renderer.incidentFrame.lines.length, 0);
  assert.equal(renderer.incidentFrame.particles.length, 0);
});

test('on-scene fire truck keeps visual beacons without changing priority or siren state', () => {
  const state = responseAt('shop', 'fire');
  const truck = emergencyActor(state);
  assert(truck.responding && truck.parked);
  assert.equal(truck.priority, false);
  const pulse = new Mesh(), idle = new Mesh();
  drawVehicle(pulse, truck, truck.yaw, {lod:1}, false, true, .05);
  drawVehicle(idle, {...truck, responding:false}, truck.yaw, {lod:1}, false, true, .05);
  assert.notDeepEqual(pulse.v, idle.v);
  assert.notEqual(mediaScene({scene:'world',pos:truck.pos,traffic:[truck]},audioPrefs({})),'siren');
});

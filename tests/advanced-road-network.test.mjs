import test from 'node:test';import assert from 'node:assert/strict';
import {urbanPlan,roadNetwork,places,spawn,bridges,walkable,SIZE} from '../src/world.js';
import {HIGHWAY,ONE_WAYS,highwayPoint,highwaySegment,accessSegment,allowedVehicle,roadSpec} from '../src/road-standards.js';
import {roadAt,roadLimit,speedCap,roadSummary,motorwayCruiseSpeed} from '../src/road-rules.js';
import {roadGraph,laneGraph,urbanRoadRoute} from '../src/urban-routing.js';
import {planRoute,segmentClear,moveSwept} from '../src/navigation.js';
import {drivingState,drivingProfile,driveStep} from '../src/driving.js';
import {trafficConstraint,expresswayTraffic,trafficSnapshot} from '../src/traffic.js';
import {additionalCrossings} from '../src/road-markings.js';
import {fresh,validate} from '../src/game.js';
const door=p=>({x:p.door[0],z:p.door[1]});
test('road hierarchy uses five actual widths and separate lane counts, preserving four city bridges, adding two ring bridges and three interior roundabouts',()=>{assert.equal(new Set(roadNetwork.map(r=>r.width)).size,4);assert.deepEqual(roadSummary().classes,{local:6,street:10,avenue:6,boulevard:2});assert(roadNetwork.some(r=>r.lanes===6&&r.width===11));assert.equal(bridges.length,6);assert.equal(urbanPlan.roundabouts.length,3);assert.equal(roadSpec({kind:'highway',width:7}).lanes,4);});
test('expressway is a 1496-unit ring with eight ramp connections and no public side junctions',()=>{const g=roadGraph(),edges=g.edges.filter(e=>e.roadClass==='highway');assert(edges.length>100);assert.equal(roadSummary().highwayLength,1496);const mixed=g.nodes.filter(n=>n.links.some(e=>e.roadClass==='highway')&&n.links.some(e=>e.roadClass!=='highway'));assert.equal(mixed.length,8);assert(mixed.every(n=>n.links.every(e=>['highway','ramp'].includes(e.roadClass))));for(const e of edges)assert(segmentClear(g.nodes[e.a],g.nodes[e.b]));});
test('automobile uses motorway, bike and motorcycle must use alternate city roads',()=>{for(const id of ['VEH_CAR','VEH_EV','VEH_BIKE','VEH_MOTO']){const r=urbanRoadRoute(HIGHWAY.entry,HIGHWAY.exit,id);assert(r?.path.length);assert.deepEqual(r.target,HIGHWAY.exit);assert.equal(r.roadIds.includes(HIGHWAY.id),['VEH_CAR','VEH_EV'].includes(id));if(id==='VEH_BIKE'||id==='VEH_MOTO'){let p=HIGHWAY.entry;for(const q of r.path){assert(!highwaySegment(p,q));p=q;}}}});
test('all 60 places remain reachable by three vehicle classes and pedestrians from spawn',()=>{for(const p of places){const end=door(p);assert(planRoute(spawn,end),p.id);for(const id of ['VEH_CAR','VEH_BIKE','VEH_MOTO']){const r=urbanRoadRoute(spawn,end,id);assert(r,p.id+' '+id);let prev=spawn;for(const q of r.path){assert(segmentClear(prev,q));assert(accessSegment(prev,q,id),p.id+' '+id);prev=q;}}}});
test('one-way roads have directed edges and no reverse arc, lane geometry matches lane counts',()=>{const g=roadGraph(),lanes=laneGraph();for(const o of ONE_WAYS){const edges=g.edges.filter(e=>e.roadId===o.id&&e.oneWay);assert(edges.length>0);for(const e of edges){assert(!g.nodes[e.b].links.some(l=>l.to===e.a));const ll=lanes.filter(l=>l.from===e.a&&l.to===e.b);assert.equal(ll.length,2);assert.notDeepEqual(ll[0].a,ll[1].a);}}const h=g.edges.find(e=>e.roadClass==='highway');assert.equal(lanes.filter(l=>l.from===h.a&&l.to===h.b).length,2);assert.equal(lanes.filter(l=>l.from===h.b&&l.to===h.a).length,2);assert(lanes.every(l=>Number.isFinite(l.a.x)&&Number.isFinite(l.b.z)));});
test('speed limit applies to automatic driving and allows high speed only on motorway',()=>{assert.equal(roadLimit({x:379,z:160}),120);assert.equal(roadLimit({x:48,z:32}),30);assert.equal(roadLimit({x:144,z:32}),60);assert.equal(roadLimit({x:16,z:32}),50);assert.equal(speedCap({x:379,z:160},40),120/3.6);assert.equal(trafficConstraint({x:379,z:160},{x:379,z:200},2,200,40).speed,120/3.6);assert.equal(roadAt({x:379,z:160}).roadClass,'highway');});
test('swept manual movement rejects motorway access by pedestrians, bikes and side entry by cars',()=>{const target={x:379,z:150};assert(highwayPoint(target));assert.equal(planRoute({x:368,z:150},target),null);assert.equal(urbanRoadRoute({x:368,z:150},target,'VEH_MOTO'),null);for(const id of ['walk','VEH_BIKE','VEH_MOTO','VEH_CAR']){const p={x:368,z:150};moveSwept(p,11,0,false,id);assert(!highwayPoint(p));}assert(allowedVehicle({roadClass:'highway'},'BUS'));assert(!allowedVehicle({roadClass:'highway'},'VEH_MOTO'));});
test('automatic car follows both ramps and reaches destination without blocking',()=>{const p={...HIGHWAY.entry},r=urbanRoadRoute(p,HIGHWAY.exit,'VEH_CAR'),path=r.path.map(q=>({...q})),d=drivingState();let steps=0,inHighway=false;for(;steps<8000&&path.length;steps++){const tc=trafficConstraint(p,path[0],steps*.05,800,30);const a=driveStep(d,p,path,{x:0,z:0},.05,drivingProfile('VEH_CAR',tc.speed),tc.limit);assert(!a.blocked);inHighway||=highwayPoint(p);}assert(inHighway);assert.equal(path.length,0);assert.deepEqual(p,HIGHWAY.exit);});
test('ring traffic continuously traverses both urban roads and motorway at bounded speed, crossings exclude expressway',()=>{for(let t=0;t<100;t+=.35){const rows=expresswayTraffic(t);assert.equal(rows.length,8);assert.deepEqual(rows,expresswayTraffic(t));for(const v of rows){assert(walkable(v.pos.x,v.pos.z));assert(v.speed*3.6<=90);}}assert(additionalCrossings().length>20);assert(additionalCrossings().every(p=>!highwayPoint(p)));});
test('V3.5.3 save migrates moved doors and restricted coordinates; schema and balances unchanged',()=>{for(const [id,x,z] of [['clinic',68,61],['tech_hub',324,68],['east_cafe',230,68],['campus_shop',192,196],['phuan_apartment',156,228]]){const s=fresh();s.urbanLayout=7;s.pos={x,z};s.cash=987654;const old=structuredClone(s),v=validate(s);assert(v);assert.equal(v.urbanLayout,9);assert.deepEqual(v.pos,door(places.find(p=>p.id===id)));assert.equal(v.cash,s.cash);assert.deepEqual(v.inventory,s.inventory);assert.deepEqual(old,s);}const s=fresh();s.urbanLayout=7;s.pos={x:379,z:150};const v=validate(s);assert(v&&!highwayPoint(v.pos));assert.equal(v.schema,1);});

test('eligible cars can reach 120 on a clear ring straight, preserving ramp limits',()=>{
 const pos={x:2.375,z:45},drive=drivingState();
 drive.speed=18;
 while(pos.z<360&&drive.speed<120/3.6){
  const cap=motorwayCruiseSpeed(roadAt(pos),'VEH_CIVIC',12);
  const step=driveStep(drive,pos,[],{x:0,z:1},1/60,drivingProfile('VEH_CIVIC',cap));
  assert(step.moved>0&&!step.blocked);
 }
 assert.equal(drive.speed,120/3.6);
 assert.equal(roadLimit({x:11,z:80}),40);
 assert.equal(motorwayCruiseSpeed(roadAt(pos),'VEH_MOTO',12),12);
});

test('the closed motorway joins without missing asphalt at any of its four corners',async()=>{
 const {drawDiagonalRoads,roadStripJoins}=await import('../src/river-render.js');
 const {Mesh}=await import('../src/renderer.js');
 const ring=urbanPlan.diagonals.find(r=>r.kind==='highway');
 const joins=roadStripJoins(ring.points);
 assert.deepEqual(joins[0],joins.at(-1));
 const cross=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
 for(const x of [5,379])for(const z of [5,379]){
  const mesh=new Mesh();
  drawDiagonalRoads(mesh,{x:x<32?0:352,z:z<32?0:352,w:32,d:32});
  const paved=(x,z)=>{
   for(let i=0;i<mesh.v.length;i+=18){
    if(mesh.v[i+1]!==.086)continue;
    const a=mesh.v.slice(i,i+3),b=mesh.v.slice(i+6,i+9),c=mesh.v.slice(i+12,i+15);
    const sides=[cross(a,b,x,z),cross(b,c,x,z),cross(c,a,x,z)];
    if(sides.every(v=>v>=-1e-8)||sides.every(v=>v<=1e-8))return true;
   }
   return false;
  };
  for(const dx of [-3,-1,0,1,3])for(const dz of [-3,-1,0,1,3])assert(paved(x+dx,z+dz),[x+dx,z+dz].join(','));
 }
});

test('asphalt covers all active city road ranges at chunk joins and T junctions',async()=>{
 const {chunks,makeChunk}=await import('../src/renderer.js');
 const asphalt=new Map();
 for(const chunk of chunks){
  const raw=makeChunk(chunk,true),bands=[];
  for(let i=0;i<raw.length;i+=18){
   const y=raw[i+1];
   if(![.080,.0804,.0808].some(height=>Math.abs(y-height)<1e-6)||raw[i+7]!==y||raw[i+13]!==y)continue;
   if(Math.abs(raw[i+3]-82/255)>1e-6)continue;
   const xs=[raw[i],raw[i+6],raw[i+12]],zs=[raw[i+2],raw[i+8],raw[i+14]];
   bands.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]);
  }
  asphalt.set(chunk.id,bands);
 }
 const bands=[...asphalt.values()];
 const covered=(x,z)=>bands.some(rows=>rows.some(([x1,x2,z1,z2])=>x>=x1-4e-5&&x<=x2+4e-5&&z>=z1-4e-5&&z<=z2+4e-5));
 assert(covered(14,14),'northwest city junction fills its outer quadrant');
 for(const road of roadNetwork)for(const [start,end] of urbanPlan.ranges(road,0,SIZE)){
  for(let k=start;k<end;k+=.8)for(const lane of [-.85,0,.85]){
   const p=urbanPlan.point(road,k,road.width*lane/2);
   assert(covered(p.x,p.z),road.id+' at '+k);
  }
 }
});

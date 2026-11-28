import test from 'node:test';
import assert from 'node:assert/strict';
import {CharacterMotion, WALK_STRIDE} from '../src/character-motion.js';
import {characterScale} from '../src/human-mesh.js';
import {DEFAULT_AVATAR, motionPose, avatarParts, jointPoint} from '../src/avatar.js';
import {characterGeometryData} from '../src/character-model.js';
import {fresh, validate} from '../src/game.js';

const point=(x=0,z=0)=>({x,z});

test('the distance-driven gait consumes only movement and scales stride for a child',()=>{
  const m=new CharacterMotion(), adult={mode:'walk',yaw:0}, child={...adult,bodyScale:characterScale(8)};
  m.update('adult',point(),adult,null,0);
  m.update('child',point(),child,null,0);
  const x=m.update('adult',point(0,WALK_STRIDE),adult,null,.1);
  const y=m.update('child',point(0,WALK_STRIDE),child,null,.1);
  assert(Math.abs(x.phase-2*Math.PI)<1e-8);
  assert(y.phase>x.phase);
  const still=m.update('adult',point(0,WALK_STRIDE),adult,null,.1);
  assert.equal(still.phase,x.phase);
  assert(still.blend<x.blend);
  assert.equal(m.update('adult',point(0,WALK_STRIDE),{mode:'idle'},null,.1,{active:false}).mode,'walk');
  assert.equal(m.update('adult',point(300,300),adult,null,.025).phase,x.phase);
});

test('stance offsets compensate root travel and keep the planted foot height within tolerance',()=>{
  const phase=p=>p*Math.PI*2/WALK_STRIDE;
  const worldFoot=(distance,shift=0)=>{
    const {rot,bob}=motionPose({mode:'walk',distanceGait:true,phase:phase(distance)+shift,speed:1.42,blend:1},18);
    const p=jointPoint(9,[0,0,0],rot);
    return {height:p[1]+bob,z:p[2]+distance};
  };
  const a=worldFoot(.03),b=worldFoot(.26);
  assert(Math.abs(a.height-b.height)<.018);
  assert(Math.abs(a.z-b.z)<.04);
});

test('two-wheeler, car and bus transitions use their own pose and preserve the authoritative position',()=>{
  for(const id of ['VEH_BIKE','VEH_MOTO','VEH_CITY','BUS']){
    const m=new CharacterMotion(), source=Object.freeze(point());
    m.update('player',source,{mode:'idle',yaw:0},null,0);
    const first=m.update('player',source,{mode:'ride',yaw:0},id,.03);
    assert(first.boarding && first.boarding.progress<.2);
    assert.notEqual(first.characterPos.x,source.x);
    const body=motionPose(first,18);
    assert(body.rot.flat().every(Number.isFinite));
    const halted=m.update('player',source,{mode:'ride',yaw:0},id,.09,{active:false});
    assert.equal(halted.boarding.progress,first.boarding.progress);
    let result;
    for(let i=0;i<8;i++)result=m.update('player',source,{mode:'ride',yaw:0},id,.1);
    assert.equal(result.boarding,null);
    assert.deepEqual(result.characterPos,source);
    const leave=m.update('player',source,{mode:'idle',yaw:0},null,.03);
    assert(leave.boarding.progress>.8);
    assert.deepEqual(source,point());
  }
});

test('no boarding transition is replayed on restore, fast-forward or invalid side access',()=>{
  for(const options of [{timeScale:16},{clear:()=>false},{reduced:true}]){
    const m=new CharacterMotion();
    m.update('player',point(),{mode:'idle'},null,0);
    assert.equal(m.update('player',point(),{mode:'ride'},'BUS',.1,options).boarding,null);
  }
  const m=new CharacterMotion();
  const restored=m.update('player',point(),{mode:'ride'},'VEH_MOTO',0);
  assert.equal(restored.boarding,null);
  assert.equal(restored.vehiclePoseId,'VEH_MOTO');
  const state=fresh();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(state))),state);
});

test('new face profiles, body proportions and ages are distinct with indexed GLB geometry',()=>{
  const base=avatarParts(DEFAULT_AVATAR,18,false);
  const female=avatarParts({...DEFAULT_AVATAR,body:'female'},18,false);
  const child=avatarParts(DEFAULT_AVATAR,7,false);
  const angular=avatarParts({...DEFAULT_AVATAR,face:'angular'},18,false);
  assert.notDeepEqual(base,female);
  assert.notDeepEqual(base,child);
  assert.notDeepEqual(base,angular);
  const high=characterGeometryData(DEFAULT_AVATAR,18,false),low=characterGeometryData(DEFAULT_AVATAR,18,true);
  assert(high.index.length>high.count*3);
  assert(low.index.length<high.index.length*.26);
  assert(high.index.every(i=>i<high.count));
  assert(high.normal.every(Number.isFinite));
  assert(high.color.every(v=>v>=0&&v<=1));
});

test('renderer preview draws both whole-body and portrait Canvas views with valid paths',async()=>{
 const {paintAvatar}=await import('../src/avatar-preview.js');
 const calls=[];
 const gradient={addColorStop(){}};
 const context={createRadialGradient(){return gradient;},clearRect(){},fillRect(){},beginPath(){},
   ellipse(...args){assert.equal(args.length,7);calls.push('ellipse');},moveTo(){},lineTo(){},
   closePath(){},fill(){calls.push('fill');},stroke(){}};
 const view={width:220,height:280,getContext:()=>context};
 paintAvatar(view,DEFAULT_AVATAR,18,'walk',2,-.3);
 assert(calls.includes('ellipse')&&calls.filter(c=>c==='fill').length>100);
 calls.length=0;
 paintAvatar(view,DEFAULT_AVATAR,18,'idle',0,-.3,true);
 assert(!calls.includes('ellipse')&&calls.filter(c=>c==='fill').length>100);
});

test('parked two-wheeler retains its position and the player steps onto the clear side',async()=>{
 const {mountVehicle,parkVehicle}=await import('../src/transport.js');
 const {distance,segmentClear}=await import('../src/navigation.js');
 const s=fresh();
 s.bike=true;s.bikeDue=s.minutes+43200;s.transport.bikePos={...s.pos};
 assert(mountVehicle(s,'VEH_BIKE'));
 const anchor={...s.pos};
 assert(parkVehicle(s,0));
 assert.deepEqual(s.transport.bikePos,anchor);
 assert(distance(s.pos,anchor)>.3);
 assert(segmentClear(anchor,s.pos));
 assert(validate(s));
});

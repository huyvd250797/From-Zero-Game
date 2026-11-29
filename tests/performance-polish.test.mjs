import test from 'node:test';import assert from 'node:assert/strict';
import {frameInterval,renderScale,pixelBudget,chunkGroups,trimCache,ShadowScheduler} from '../src/performance.js';
import {graphicsPrefs,graphicsConfig,ResolutionController,PRESETS} from '../src/graphics.js';
import {meshArrays} from '../src/three-bridge.js';import {chunks,makeChunk,Renderer} from '../src/renderer.js';
import {fresh,validate} from '../src/game.js';import {trafficSnapshot} from '../src/traffic.js';
test('eco cap and resolution budget do not alter save',()=>{const s=fresh(),before=structuredClone(s),p=graphicsPrefs({quality:3,eco:true});assert(p.eco);assert.equal(graphicsConfig(p).fps,30);assert.equal(graphicsConfig(p).shadow,1024);assert.equal(frameInterval({quality:3,eco:true}),1000/30);assert.equal(graphicsPrefs({eco:'true'}).eco,false);assert.deepEqual(s,before);assert(validate(s));});
test('internal pixel budget limits DPR without changing screen dimensions',()=>{for(const q of [0,1,2,3])for(const [w,h] of [[390,844],[1440,900],[3840,2160]])for(const eco of [false,true]){const b=pixelBudget(q,eco),s=renderScale(w,h,2,4096,b);assert(s>0&&s<=2);assert(w*h*s*s<=b+1e-6);assert(w*s<=4096+1e-6&&h*s<=4096+1e-6);}});
test('36 macro chunks partition all 144 canonical regions, no duplicate geometry',()=>{const g=chunkGroups(chunks);assert.equal(g.length,36);assert(g.every(x=>x.members.length===4));assert.deepEqual(g.flatMap(x=>x.members.map(c=>c.id)).sort(),chunks.map(c=>c.id).sort());let total=0,batches=0,oldDraws=0,newDraws=0;for(const group of g){const parts=group.members.map(c=>makeChunk(c,true));const size=parts.reduce((n,p)=>n+p.length,0),merged=new Float32Array(size);let offset=0;for(const part of parts){merged.set(part,offset);offset+=part.length;oldDraws+=meshArrays(part).groups.length;}const d=meshArrays(merged);total+=size;batches+=d.count;newDraws+=d.groups.length;}assert.equal(total/6,batches);assert(newDraws<oldDraws);});
test('streaming trim never disposes a currently visible batch',()=>{const cache=new Map(Array.from({length:40},(_,i)=>[i,i])),active=new Set([0,1,2,39]),disposed=[];trimCache(cache,active,18,v=>disposed.push(v));assert.equal(cache.size,18);assert.equal(disposed.length,22);assert([...active].every(k=>cache.has(k)&&!disposed.includes(k)));trimCache(cache,new Set(cache.keys()),3,()=>assert.fail());assert.equal(cache.size,18);});
test('shadow scheduler refreshes by interval and camera/chunk changes, clears on night',()=>{const s=new ShadowScheduler(),c={x:0,z:0,zoom:1};assert(s.update(0,c,'a',1));assert(!s.update(20,c,'a',1));assert(s.update(20,{...c,x:2},'a',1));assert(s.update(25,c,'b',1));assert(!s.update(40,c,'b',1));assert(s.update(125,c,'b',1));assert(!s.update(130,c,'b',1,false));assert(s.update(131,c,'b',1));});
test('sustained slow frame times below 1 Hz boundary lower adaptive resolution',()=>{const r=new ResolutionController();for(let i=0;i<30;i++)r.sample(350,PRESETS[2]);assert.equal(r.scale,PRESETS[2].minScale);assert.equal(r.sample(3000,PRESETS[2]),PRESETS[2].minScale);});
test('untextured dynamic conversion matches full conversion without UV allocations',()=>{const d=makeChunk(chunks[0],false),a=meshArrays(d,{grouped:false}),b=meshArrays(d,{grouped:false,withUV:false});assert.equal(b.uv,null);for(const k of ['position','normal','color','index','groups','count'])assert.deepEqual(b[k],a[k]);});
test('traffic snapshot remains independent and deterministic at fractional times',()=>{const a=trafficSnapshot(33.123),b=trafficSnapshot(33.123);assert.deepEqual(a,b);a[0].pos.x=-999;assert.notEqual(trafficSnapshot(33.123)[0].pos.x,-999);assert(b.every(v=>Number.isFinite(v.pos.x)&&Number.isFinite(v.speed)));});
test('dynamic renderer skips NPC source when separate actors are enabled',()=>{const r=new Renderer(null,{defer:true});r.width=390;r.height=844;r.unit=12;r.camera={x:21,z:36,yaw:38,zoom:3};r.npcFrame={*[Symbol.iterator](){throw Error('duplicate NPC pass');}};assert(r.dynamicGeometry(fresh(),[],{mode:'idle'},1,{separateActors:true}).length>0);});

test('dynamic geometry can reuse capacity without changing positions, normals, colors or winding',()=>{
 const raw=makeChunk(chunks[0],false),size=raw.length/6;
 const buffers={stream:new Float32Array(size*10),position:new Float32Array(size*3),
  normal:new Float32Array(size*3),color:new Float32Array(size*3),index:new Uint32Array(size)};
 for(const data of [raw,raw.subarray(0,180),raw.subarray(0,0),raw]){
  const expected=meshArrays(data,{grouped:false,ao:true,withUV:false});
  const actual=meshArrays(data,{grouped:false,ao:true,withUV:false,buffers});
  for(const key of ['position','normal','color','index']){
   assert.equal(actual[key],buffers[key]);
   assert.deepEqual(actual[key].subarray(0,expected[key].length),expected[key]);
  }
  assert.deepEqual(actual.groups,expected.groups);
 }
});

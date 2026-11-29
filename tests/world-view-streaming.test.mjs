import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CameraControl,DEFAULT_PITCH,cameraBasis,screenToWorldDelta} from '../src/camera-control.js';
import {overviewForZoom,streamView} from '../src/view-streaming.js';

test('pinch scale, translation and rotation keep the same world point under the midpoint',()=>{
 const camera={x:110,z:93,yaw:30,pitch:DEFAULT_PITCH,zoom:1.8};
 const rig=new CameraControl(camera);
 const from={x:52,y:-71},to={x:-22,y:58},base=4,elevation=11;
 const anchor=point=>{
  const unit=base*camera.zoom;
  const d=screenToWorldDelta(point.x,point.y-unit*elevation*cameraBasis(camera).c,camera,unit);
  return [camera.x+d.x,camera.z+d.z];
 };
 const expected=anchor(from);
 rig.anchorGesture(camera,from,to,base,.72,36,elevation);
 anchor(to).forEach((value,i)=>assert(Math.abs(value-expected[i])<1e-8));
 assert.equal(rig.mode,'free');
 assert.equal(rig.update(camera,camera,.016,{obstacles:[]}),false);
});

test('atlas uses distinct entrance and exit thresholds',()=>{
 assert.equal(overviewForZoom(.36,false),true);
 assert.equal(overviewForZoom(.41,false),false);
 assert.equal(overviewForZoom(.41,true),true);
 assert.equal(overviewForZoom(.51,true),false);
});

test('stream assembles a cold viewport over several frames, then maintains a hard cache cap after a jump',()=>{
 const rows=offset=>Array.from({length:12},(_,i)=>({chunk:{id:String(offset+i),x:32*(offset+i),z:0,w:32,d:32},low:false}));
 const cache=new Map(),released=[];
 const options={camera:{x:0,z:0},limit:6,capacity:8,create:(c,low)=>({id:c.id,low}),release:e=>released.push(e.id)};
 let view;
 for(let index=0;index<6;index++){
  view=streamView(cache,rows(0),options);
  assert.equal(view.entries.length,index+1);
  assert.equal(view.built,1);
  assert.equal(view.ready,index===5);
 }
 assert.equal(view.entries[0].id,'0');
 options.camera.x=50*32;
 for(let index=0;index<7;index++){
  view=streamView(cache,rows(50),options);
  assert(cache.size<=options.capacity);
  assert(view.built<=1);
 }
 assert.equal(view.ready,true);
 assert.equal(view.entries[0].id,'50');
 assert(released.length>0);
 const smaller=streamView(cache,rows(50),{...options,limit:2,capacity:3});
 assert(smaller.ready);
 assert.equal(smaller.built,0);
 assert.equal(cache.size,3);
});

test('a ready low-detail chunk can remain visible until high detail is built',()=>{
 const chunks=[{id:'a',x:0,z:0,w:32,d:32},{id:'b',x:32,z:0,w:32,d:32}];
 const cache=new Map(chunks.map(chunk=>[chunk.id+':true',{id:chunk.id,low:true}]));
 const options={camera:{x:0,z:0},capacity:3,limit:2,create:(c,low)=>({id:c.id,low}),release:()=>{}};
 const rows=chunks.map(chunk=>({chunk,low:false}));
 const first=streamView(cache,rows,options);
 assert.deepEqual(first.entries.map(e=>e.low),[false,true]);
 assert.equal(first.ready,true);
 const second=streamView(cache,rows,options);
 assert.deepEqual(second.entries.map(e=>e.low),[false,false]);
 assert.equal(second.pending,0);
});

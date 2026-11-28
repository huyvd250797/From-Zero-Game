import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {FLEET_PREVIEWS} from '../src/fleet-catalog.js';
import {vehicleTypes} from '../src/transport-state.js';
import {COLLECTION} from '../src/vehicle-collection.js';
import {Mesh} from '../src/renderer.js';
import {createVehicleBatch, VEHICLE_SURFACES} from '../src/vehicle-design.js';
import {drawVehicle} from '../src/vehicle-visual.js';
import {previewTriangles} from '../src/vehicle-showroom.js';
import {vehicleLampPoints} from '../src/vehicle-lights.js';

const build=(variant,lod,visual={},night=false,time=0)=>{
  const mesh=createVehicleBatch(Mesh);
  drawVehicle(mesh,{...variant,pos:{x:0,z:0}},0,{lod,...visual},false,night,time);
  return mesh;
};
const hash=data=>createHash('sha256').update(Buffer.from(new Float32Array(data).buffer)).digest('hex');

test('the gallery lists all 15 ownable, two transit, and six active service variants',()=>{
  assert.equal(FLEET_PREVIEWS.length,23);
  assert.deepEqual(FLEET_PREVIEWS.filter(v=>v.group==='private').map(v=>v.id),vehicleTypes.map(v=>v.id));
  assert.equal(new Set(FLEET_PREVIEWS.map(v=>v.key)).size,23);
  assert.deepEqual(new Set(FLEET_PREVIEWS.filter(v=>v.service).map(v=>v.service)),new Set(['police','ambulance','fire','tow','military']));
});

test('all 23 variants have distinct meshes, correct material tags, and bounded monotonic LOD',()=>{
  const signatures=new Set();
  for(const row of FLEET_PREVIEWS){
    const lods=[0,1,2].map(lod=>build(row,lod));
    const counts=lods.map(m=>m.tags.length);
    assert(counts[0]>counts[1]&&counts[1]>counts[2],row.key);
    assert(counts[2]<1150&&counts[2]/counts[0]<.45,row.key+': '+counts);
    for(const mesh of lods) {
      assert.equal(mesh.v.length,mesh.tags.length*18,row.key);
      assert(mesh.tags.every(k=>k>=0&&k<VEHICLE_SURFACES.length));
      assert(mesh.v.every(Number.isFinite));
    }
    signatures.add(hash(lods[0].v));
  }
  assert.equal(signatures.size,23);
});

test('bus doors and route display render finite and distinct states, independent of fare mechanics',()=>{
  const bus=FLEET_PREVIEWS.find(v=>v.id==='BUS');
  assert.notEqual(hash(build(bus,1).v),hash(build(bus,1,{doorsOpen:true}).v));
  assert.notEqual(hash(build(bus,1).v),hash(build({...bus,line:'BUS_01'},1).v));
  assert.notEqual(hash(build(bus,1).v),hash(build(bus,1,{braking:true},true).v));
});

test('all emergency kits animate and paint, wet and night views render actual distinct surfaces',()=>{
  for(const row of FLEET_PREVIEWS.filter(v=>v.service&&v.service!=='military')){
    const v={...row,priority:true};
    assert.notEqual(hash(build(v,1,{},true,0).v),hash(build(v,1,{},true,.28).v),row.key);
  }
  for(const key of ['VEH_CITY','BUS','ambulance','tow','police-bike','fire']){
    const row=FLEET_PREVIEWS.find(v=>v.key===key);
    const view=mode=>previewTriangles(row.id,.53,row.color,'gloss',null,null,mode,{...row,priority:true});
    assert.notDeepEqual(view('night').map(t=>t.color),view('studio').map(t=>t.color));
    assert.notDeepEqual(view('wet').map(t=>t.color),view('studio').map(t=>t.color));
  }
});

test('fast wheel rotation and steering change geometry without changing the owner position',()=>{
  for(const id of ['VEH_BIKE','VEH_MOTO','VEH_CITY','BUS','VEH_TRUCK']){
    const row=Object.freeze(FLEET_PREVIEWS.find(v=>v.key===id));
    assert.notEqual(hash(build(row,1).v),hash(build(row,1,{distance:2.17,steer:.26}).v),id);
  }
});

test('lamp schema follows the revised body while preserving condition, brake and reverse response',()=>{
  for(const id of [...Object.keys(COLLECTION),'VEH_BIKE','VEH_MOTO','BUS','VEH_TRUCK','TAXI']){
    const v={id,pos:{x:24,z:32},condition:{body:100,lights:100}};
    const lights=vehicleLampPoints(v,0,{braking:true,gear:-1},1);
    assert(lights.some(l=>l.kind==='head'&&l.z>32));
    assert(lights.some(l=>l.kind==='tail'&&l.z<32&&l.intensity===1));
    assert.equal(vehicleLampPoints({...v,condition:{...v.condition,lights:0}},0,{braking:true},1).length,0);
  }
});

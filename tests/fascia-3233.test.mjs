import test from 'node:test';
import assert from 'node:assert/strict';
import {realisticCoachwork} from '../src/vehicle-asset-mesh.js';
import {COACHWORK_ASSETS} from '../src/vehicle-coachwork-assets.js';
import {COLLECTION} from '../src/vehicle-collection.js';
import {renderShowroom} from '../src/vehicle-showroom.js';

test('all collection lens and plate triangles stay outside the body end planes',()=>{
  for(const [id,{d}] of Object.entries(COLLECTION))for(const lod of [0,1,2]){
    for(const groups of [realisticCoachwork(id,lod),COACHWORK_ASSETS[id][lod]]){
      for(const [role,minClearance] of [['head',.025],['tail',.025],['plate',.023]]){
        const buffer=groups[role];
        assert(buffer?.length,id+': '+role);
        for(let i=0;i<buffer.length;i+=9){
          const z=[buffer[i+2],buffer[i+5],buffer[i+8]];
          assert(z.every(value=>Math.abs(value)>d*.5+minClearance),id+': '+role);
          assert(z.every(value=>Math.sign(value)===Math.sign(z[0])&&Math.abs(value-z[0])<.00011));
        }
      }
    }
  }
});

test('electric signature sits above and clear of both lens arrays',()=>{
  for(const id of ['VEH_VF6','VEH_VF7','VEH_VF8']){
    const {d}=COLLECTION[id];
    const groups=realisticCoachwork(id,0);
    for(const role of ['head','tail']){
      const y=[[],[]],v=groups[role];
      for(let i=0;i<v.length;i+=3){
        const depth=Math.abs(v[i+2])-d*.5;
        y[depth<.03?0:1].push(v[i+1]);
      }
      assert(Math.min(...y[0])>Math.max(...y[1])+.003,id+': '+role);
    }
  }
});

test('showroom renders at an increased backing resolution for phone-width displays',()=>{
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
  const canvas={clientWidth:390,width:420,height:250,getContext:()=>ctx};
  renderShowroom(canvas,'VEH_CIVIC',5.71,'#39434d','gloss');
  assert(canvas.width>=585);
  assert.equal(canvas.height,Math.round(canvas.width*.59));
});

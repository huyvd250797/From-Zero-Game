import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {geometryFromArrays,syncCamera,ThreeRenderer} from '../src/renderer-three.js';import {ThreeAssets,ClipPlayer,disposeModel} from '../src/three-assets.js';
import {cameraSpec,meshArrays} from '../src/three-bridge.js';import {Renderer,Mesh,makeChunk,chunks} from '../src/renderer.js';
import {vendorInventory,THREE_VERSION} from '../scripts/three-vendor.mjs';
test('pinned real Three.js revision, transitive local vendor modules and license',async()=>{assert.equal(T.REVISION,'180');assert.equal(THREE_VERSION,'0.180.0');const graph=await vendorInventory();assert(graph.has('build/three.module.js'));assert(graph.has('build/three.core.js'));assert(graph.has('LICENSE'));assert(graph.has('examples/jsm/loaders/GLTFLoader.js'));assert(graph.has('examples/jsm/postprocessing/EffectComposer.js'));assert.equal(typeof ThreeRenderer,'function');});
test('actual Three camera projection agrees with old labels and click-to-move',()=>{const legacy=new Renderer(null,{defer:true}),cam=new T.OrthographicCamera();legacy.width=1440;legacy.height=900;legacy.unit=15;for(const yaw of [0,38,90,180,270]){legacy.camera={x:31,z:47,yaw,zoom:1};syncCamera(cam,cameraSpec(legacy.camera,legacy.width,legacy.height,legacy.unit));for(const [x,y,z] of [[21,0,36],[44,8,80],[51,1.2,49]]){const p=legacy.project(x,y,z),v=new T.Vector3(x,y,z).project(cam);assert(Math.abs((v.x+1)*720-p.x)<1e-6);assert(Math.abs((1-v.y)*450-p.y)<1e-6);}}});
test('real BufferGeometry, grouped PBR material indices and instanced bounds',()=>{const data=meshArrays(makeChunk(chunks[0],false)),g=geometryFromArrays(data);assert.equal(g.index.count,data.count);assert.equal(g.groups.reduce((n,a)=>n+a.count,0),data.count);assert(g.boundingSphere.radius>0);const mats=Array.from({length:7},()=>new T.MeshStandardMaterial({vertexColors:true}));const i=new T.InstancedMesh(g,mats,2);i.setMatrixAt(0,new T.Matrix4());i.setMatrixAt(1,new T.Matrix4().makeTranslation(32,0,0));i.computeBoundingSphere();assert(i.boundingSphere.radius>g.boundingSphere.radius);i.dispose();g.dispose();mats.forEach(m=>m.dispose());});
test('official GLTFLoader parses the real bundled bench, SkeletonUtils clone works',async()=>{const b=await readFile(new URL('../src/assets/bench.glb',import.meta.url));const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');let meshes=0;gltf.scene.traverse(o=>{if(o.isMesh)meshes++;});assert(meshes>0);const assets=new ThreeAssets({loadAsync:async()=>gltf});const u=new URL('../src/assets/bench.glb',import.meta.url);const a=await assets.instance(u),c=await assets.instance(u);assert.notEqual(a.scene,c.scene);assert.equal(assets.cache.size,1);assets.clear();});
test('real AnimationMixer updates a model and releases its root',()=>{const root=new T.Group(),clip=new T.AnimationClip('walk',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,2])]);const p=new ClipPlayer(root,[clip]);assert(!p.play('missing'));assert(p.play('walk'));p.update(.25);assert(Math.abs(root.position.x-.5)<1e-6);p.dispose();});

import {createAvatarRig,makeAvatarClips,CharacterScene} from '../src/three-character.js';
import {DEFAULT_AVATAR,JOINTS,MODES,NPC_MODES,ACTIVITY_MODES} from '../src/avatar.js';
import {fresh} from '../src/game.js';
test('real Three SkinnedMesh binds 13 bones and all player and NPC clips drive skeleton',()=>{const rig=createAvatarRig(DEFAULT_AVATAR,18);assert(rig.mesh.isSkinnedMesh);assert.equal(rig.mesh.skeleton.bones.length,JOINTS.length);assert.equal(makeAvatarClips(18).length,19);assert.equal(rig.mesh.geometry.getAttribute('skinIndex').count,rig.mesh.geometry.getAttribute('position').count);for(const mode of [...MODES,...NPC_MODES,...ACTIVITY_MODES]){assert(rig.player.play(mode,0));rig.player.update(.15);rig.root.updateMatrixWorld(true);rig.mesh.skeleton.update();assert(rig.mesh.skeleton.boneMatrices.every(Number.isFinite));}rig.player.play('walk',0);rig.player.update(.15);assert(Math.abs(rig.bones[7].quaternion.x)>.01);rig.dispose();});
test('actor lifecycle replaces changed appearance and removes hidden player without duplicate geometry',()=>{const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),renderer={quality:1,camera:{zoom:1},width:100,height:100,project:()=>({x:-999,y:-999})};assert.equal(actors.update(s,{mode:'idle'},renderer),1);const first=actors.actors.get('player').rig;s.appearance={...DEFAULT_AVATAR,body:'female'};assert.equal(actors.update(s,{mode:'walk'},renderer),1);assert.notEqual(actors.actors.get('player').rig,first);assert.equal(scene.children.length,1);assert.equal(actors.update({...s,transitVisual:'bus'},{mode:'idle'},renderer),0);assert.equal(scene.children.length,0);actors.dispose();});
test('actual Three.js projection stays aligned at variable camera pitch and zoom',()=>{const legacy=new Renderer(null,{defer:true}),cam=new T.OrthographicCamera();legacy.width=390;legacy.height=844;for(const yaw of [0,38,90,270])for(const pitch of [20,34,60,82])for(const unit of [3.9,24.18]){legacy.unit=unit;legacy.camera={x:31,z:47,yaw,pitch,zoom:1};syncCamera(cam,cameraSpec(legacy.camera,legacy.width,legacy.height,unit));for(const [x,y,z] of [[21,0,36],[44,8,80],[51,1.2,49]]){const p=legacy.project(x,y,z),v=new T.Vector3(x,y,z).project(cam);assert(Math.abs((v.x+1)*195-p.x)<1e-6);assert(Math.abs((1-v.y)*422-p.y)<1e-6);}}});
import {roomLayout,roomGeometry,interiorView} from '../src/interiors.js';
import {threeInterior} from '../src/interior-three.js';
test('interior Three.js mesh and orthographic picking agree with local projected geometry',()=>{assert.equal(typeof threeInterior,'function');const s=fresh(),raw=roomGeometry(roomLayout(s,'shop')),g=geometryFromArrays(meshArrays(raw,{grouped:false}));assert(g.index.count>0);assert(g.boundingSphere.radius>0);const v=interiorView(390,320),cam=new T.OrthographicCamera();syncCamera(cam,cameraSpec(v.camera,v.width,v.height,v.unit));for(const [x,y,z] of [[4.5,0,5.5],[1,1.4,4],[7.5,1,1]]){const a=v.project(x,y,z),b=new T.Vector3(x,y,z).project(cam);assert(Math.abs((b.x+1)*195-a.x)<1e-6);assert(Math.abs((1-b.y)*160-a.y)<1e-6);}g.dispose();});
import {NpcPresentation} from '../src/living-npc.js';
import {COLLECTION as CABIN_COLLECTION,isCabinVehicle} from '../src/vehicle-collection.js';
test('Three character scene uses shared fractional NPC frame, pace and pause flag',()=>{const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),c=new NpcPresentation();s.minutes=450;const renderer={quality:0,camera:{zoom:1},width:100,height:100,project:()=>({x:50,y:50})};c.update(450,s,1/60);const n=c.update(450+1/60,s,1/60).find(n=>n.id==='NPC_SAO');renderer.npcFrame=[n];actors.update(s,{mode:'idle'},renderer);const rig=actors.actors.get(n.id).rig;assert.equal(rig.root.position.x,n.pos.x);assert.equal(rig.root.position.z,n.pos.z);assert.equal(rig.player.current.getEffectiveTimeScale(),n.walkRate);const paused=c.update(450+1/60,s,1/60,false).find(n=>n.id==='NPC_SAO');renderer.npcFrame=[paused];actors.update(s,{mode:'idle'},renderer);assert.equal(rig.player.current.getEffectiveTimeScale(),0);actors.dispose();assert.equal(scene.children.length,0);});
import {drawVehicle,drawSignal} from '../src/vehicle-visual.js';
test('real Three.js vehicle and traffic signal meshes convert to renderable BufferGeometry',()=>{const m=new Mesh();drawVehicle(m,{id:'VEH_CAR',pos:{x:48,z:48}},.5,{distance:3,steer:.4,braking:true});drawSignal(m,50,50,'green');const g=geometryFromArrays(meshArrays(new Float32Array(m.v),{grouped:false}));assert(g.getAttribute('position').count>0);assert(g.index.count>0);assert(g.boundingSphere.radius>0);g.dispose();});
import {ThreeAtmosphere} from '../src/three-weather.js';
import {vehicleLampPoints} from '../src/vehicle-lights.js';
import {weatherAt} from '../src/weather.js';
test('actual Three weather updates fog, wet PBR road, bounded light pools and cleanup',()=>{const scene=new T.Scene(),a=new ThreeAtmosphere(scene),s=fresh();s.minutes=1320;s.pos={x:26,z:42};const r={prefs:{quality:3},weatherEffects:true,camera:{...s.pos},width:390,height:844,unit:7,project(x,y,z){return {x:195+(x-s.pos.x)*7,y:422+(z-s.pos.z-y)*7}},metrics:{low:false},materials:[null,new T.MeshStandardMaterial({roughness:.96})]};let m=a.update(weatherAt(s.minutes,'storm'),r,s,{},[],0);assert(m.lamps>6&&m.localLights<=6);assert.equal(a.glow.count,m.lamps);assert.equal(a.bulbs.count,m.lamps);assert.equal(a.reflection.mesh.count,m.lamps);assert.equal(m.reflections,m.lamps);assert(a.clouds.mesh.count<=16);assert(r.materials[1].roughness<.3);assert(scene.fog.isFog);assert(a.lamps.some(l=>l.intensity>0));s.transport.vehicles=[{id:'VEH_CAR',pos:s.pos,yaw:0}];s.transport.active='VEH_CAR';r.vehicleLamps=vehicleLampPoints(s.transport.vehicles[0],0,{},weatherAt(s.minutes,'storm').night);m=a.update(weatherAt(s.minutes,'storm'),r,s,{yaw:0},[],1);assert.equal(m.headlights,2);assert.equal(m.vehicleLamps,4);assert.equal(a.vehicleLenses.count,4);assert.equal(a.heads.filter(l=>l.visible&&l.intensity>0).length,2);assert(a.heads.slice(2).every(l=>!l.visible&&l.intensity===0));r.weatherEffects=false;m=a.update(weatherAt(s.minutes,'storm'),r,s,{},[],2);assert.equal(m.headlights,2);assert.equal(a.vehicleGlow.mesh.count,4);r.vehicleLamps=[];m=a.update(weatherAt(s.minutes,'storm'),r,s,{},[],3);assert.equal(m.headlights,0);assert.equal(a.vehicleLenses.count,0);assert(a.heads.every(l=>l.intensity===0));assert.equal(r.materials[1].roughness,.96);assert(a.lamps.every(l=>l.intensity===0));assert(!a.reflection.mesh.visible);assert(!a.clouds.mesh.visible);a.dispose();assert.equal(scene.children.length,0);assert.equal(scene.fog,null);r.materials[1].dispose();});
test('real Three macro batch uses grouped material indices and preserves triangles',()=>{const parts=chunks.slice(0,4).map(c=>makeChunk(c,true)),raw=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let off=0;for(const part of parts){raw.set(part,off);off+=part.length;}const d=meshArrays(raw),g=geometryFromArrays(d);assert.equal(g.index.count,raw.length/6);assert(g.groups.length<=7);g.dispose();});
// Reuse and cache pressure are distinct contracts: only named offscreen rigs below the
// retention budget may survive a brief absence. Do not project the entire city into one pixel.
test('actual Three NPC rig is reused briefly offscreen within retention budget and expires',()=>{
 const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),r={quality:0,camera:{zoom:2},width:100,height:100,project:()=>({x:50,y:50})};
 const npc=new NpcPresentation().update(450,s,1/60).find(n=>n.id==='NPC_SAO');assert(npc&&!npc.vehicleId,'fixture must be a named pedestrian');r.npcFrame=[npc];
 actors.update(s,{mode:'idle'},r);const id=npc.id,entry=actors.actors.get(id);assert(entry,'visible pedestrian must have a rig');const rig=entry.rig;
 r.project=()=>({x:-999,y:-999});actors.update(s,{mode:'idle'},r);assert.equal(actors.actors.get(id)?.rig,rig,'one hidden named rig must remain cached');assert(!rig.root.visible);
 r.project=()=>({x:50,y:50});actors.update(s,{mode:'idle'},r);assert.equal(actors.actors.get(id)?.rig,rig,'brief return must reuse the original rig');assert(rig.root.visible);
 r.project=()=>({x:-999,y:-999});actors.actors.get(id).lastSeen=performance.now()-6100;actors.update(s,{mode:'idle'},r);assert(!actors.actors.has(id),'expired offscreen rig must be released');assert(!scene.children.includes(rig.root));
 actors.dispose();assert.equal(scene.children.length,0);
});
test('actual Three crowded NPC cache enforces offscreen budget and recreates evicted rigs',()=>{
 const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),r={quality:0,camera:{zoom:2},width:100,height:100,project:()=>({x:50,y:50})};
 r.npcFrame=new NpcPresentation().update(450,s,1/60).map(n=>({...n,inside:false,vehicleId:null}));assert(r.npcFrame.length>16,'crowd fixture must exceed retention budget');
 actors.update(s,{mode:'idle'},r);const old=new Map(r.npcFrame.map(n=>[n.id,actors.actors.get(n.id)?.rig]));assert([...old.values()].every(Boolean));
 r.project=()=>({x:-999,y:-999});actors.update(s,{mode:'idle'},r);const hidden=[...actors.actors].filter(([id])=>id!=='player');assert(hidden.length<=16);assert(hidden.every(([,a])=>!a.rig.root.visible));
 const evicted=r.npcFrame.filter(n=>!actors.actors.has(n.id));assert(evicted.length>=r.npcFrame.length-16);assert(evicted.every(n=>!scene.children.includes(old.get(n.id).root)));
 const n=evicted[0];r.npcFrame=[n];r.project=()=>({x:50,y:50});actors.update(s,{mode:'idle'},r);const restored=actors.actors.get(n.id)?.rig;assert(restored&&restored!==old.get(n.id));assert(restored.root.visible);
 actors.dispose();assert.equal(scene.children.length,0);
});
test('actual Three NPC rider rig requires a rendered vehicle and car occupants remain hidden',()=>{
 const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),r={quality:0,camera:{zoom:2},width:100,height:100,project:()=>({x:50,y:50}),mobilityActors:new Set()};
 const rows=new NpcPresentation().update(450,s,1/60),rider=rows.find(n=>n.vehicleId==='VEH_BIKE'),driver=rows.find(n=>isCabinVehicle(n.vehicleId));assert(rider,'real bicycle commuter');assert(driver,'real cabin-vehicle commuter');
 // Test the real schedule plus every supported cabin model, independent of resident car allocation.
 for(const vehicleId of new Set([driver.vehicleId,'VEH_CAR','VEH_EV','VEH_LUX','VEH_TRUCK',...Object.keys(CABIN_COLLECTION)])){
  r.mobilityActors=new Set();r.npcFrame=[rider,{...driver,vehicleId}];actors.update(s,{mode:'idle'},r);assert(!actors.actors.get(rider.id)?.rig.root.visible,vehicleId);assert(!actors.actors.has(driver.id),vehicleId);
  r.mobilityActors=new Set([rider.id,driver.id]);actors.update(s,{mode:'idle'},r);assert(actors.actors.get(rider.id)?.rig.root.visible,vehicleId);assert(!actors.actors.has(driver.id),vehicleId);
 }
 actors.dispose();assert.equal(scene.children.length,0);
});

test('Three animation crossfade releases completed old actions and keeps reselected clip',()=>{const root=new T.Group(),clips=['a','b'].map(name=>new T.AnimationClip(name,1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,1])]));const player=new ClipPlayer(root,clips);player.play('a');const a=player.current;player.play('b',.18);player.update(.1);player.play('a',.18);player.update(.2);assert.equal(player.current,a);assert(a.isRunning());assert.equal(player.fading.size,0);assert(!player.mixer.clipAction(clips[1]).isRunning());player.dispose();});
test('paused world presentation does not advance player animation',()=>{const scene=new T.Scene(),actors=new CharacterScene(scene),s=fresh(),r={quality:0,camera:{zoom:2},width:100,height:100,npcFrame:[],project:()=>({x:50,y:50}),presentationActive:true};actors.update(s,{mode:'walk'},r);const rig=actors.actors.get('player').rig;actors.last=performance.now()-100;actors.update(s,{mode:'walk'},r);const t=rig.player.current.time;assert(t>0);r.presentationActive=false;actors.last=performance.now()-100;actors.update(s,{mode:'walk'},r);assert.equal(rig.player.current.time,t);r.presentationActive=true;actors.last=performance.now()-100;actors.update(s,{mode:'walk'},r);assert.equal(rig.player.current.time,t);actors.dispose();});

// Official loader + SkeletonUtils clone + custom geometry use the original packaged GLB rig.
test('actual character GLB templates load and drive all 19 clips without changing bone names',async()=>{const {registerAvatarTemplate,avatarTemplateCount}=await import('../src/three-character.js');const {TEMPLATE_KEYS}=await import('../src/character-model.js');for(const key of TEMPLATE_KEYS){const b=await readFile('src/assets/characters/'+key+'.glb');const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');registerAvatarTemplate(key,gltf);}assert.equal(avatarTemplateCount(),4);for(const a of [DEFAULT_AVATAR,{...DEFAULT_AVATAR,body:'female',hair:'ponytail'}]){const rig=createAvatarRig(a,18,false);assert.equal(rig.source,'GLB');assert.deepEqual(rig.bones.map(b=>b.name),JOINTS.map(j=>j[0]));for(const mode of [...MODES,...NPC_MODES,...ACTIVITY_MODES]){assert(rig.player.play(mode,0));rig.player.update(.15);rig.root.updateMatrixWorld(true);rig.mesh.skeleton.update();assert(rig.mesh.skeleton.boneMatrices.every(Number.isFinite));}rig.dispose();}});
// Extended interior still uses the same Three geometry and orthographic projection as the city.
test('expanded apartment geometry and camera are compatible with real Three.js',async()=>{const {buildingLayout,buildingView}=await import('../src/interior-world.js');const s=fresh();s.housing.residence={id:'PROP_APT',mode:'owned'};s.housing.furniture=['FUR_BED','FUR_AC'];const layout=buildingLayout(s,'apartment',true);assert.equal(layout.space.rooms.length,4);const g=geometryFromArrays(meshArrays(roomGeometry(layout,true),{grouped:false}));assert(g.index.count>0);assert(g.boundingBox.max.x>18);assert(g.boundingBox.max.z>12);const view=buildingView(390,730,layout,{x:4.5,z:12.5},1,38,true),camera=new T.OrthographicCamera();syncCamera(camera,cameraSpec(view.camera,view.width,view.height,view.unit));for(const p of [[4.5,0,12.5],[10.5,.6,1.5],[18.5,1,12.5]]){const a=view.project(...p),v=new T.Vector3(...p).project(camera);assert(Math.abs((v.x+1)*195-a.x)<1e-6);assert(Math.abs((1-v.y)*365-a.y)<1e-6);}g.dispose();});

import {ThreeRiver} from '../src/three-river.js';
import {river} from '../src/world.js';
test('real Three river surface has bank-aligned geometry, updates time and releases GPU resources',()=>{const scene=new T.Scene(),surface=new ThreeRiver(scene),camera=new T.OrthographicCamera();camera.position.set(10,30,10);camera.lookAt(0,0,0);camera.updateMatrixWorld();const light=new T.DirectionalLight(0xffffff,1);light.position.set(3,8,2);const r={view:camera,sun:light,quality:2,prefs:{},weather:{night:0,wind:.5}};assert(scene.children.includes(surface.mesh));const p=surface.mesh.geometry.attributes.position;assert.equal(p.count,river.samples.length*5);for(let i=0;i<p.count;i+=5){const z=p.getZ(i),b=river.banks(z);assert(Math.abs(p.getX(i)-b.left)<.0001);assert(Math.abs(p.getX(i+4)-b.right)<.0001);}surface.update(r,12,600);assert.equal(surface.mesh.material.uniforms.time.value,12);assert.equal(surface.mesh.material.uniforms.daylight.value,1);r.weather.night=1;r.quality=0;surface.update(r,13,1200);assert.equal(surface.mesh.material.uniforms.detail.value,0);assert(surface.mesh.material.uniforms.daylight.value<.1);surface.dispose();assert(!scene.children.includes(surface.mesh));});

import {vehicleMaterials,VehicleScene} from '../src/three-vehicles.js';
import {createVehicleBatch,VEHICLE_SURFACES} from '../src/vehicle-design.js';
test('actual Three vehicle PBR material groups, mobile configuration, buffer reuse and disposal',()=>{const scene=new T.Scene(),v=new VehicleScene(scene,null),batch=createVehicleBatch(Mesh);drawVehicle(batch,{id:'VEH_CAR',pos:{x:0,z:0},color:'#334455',finish:'metal'},0,{lod:0,braking:true});assert(v.materials[1].isMeshPhysicalMaterial);assert(v.materials[2].roughness>v.materials[0].roughness);assert(v.materials.at(-1).isMeshBasicMaterial);v.configure(3,false);assert(v.materials[4].transparent);v.configure(1,true);assert(!v.materials[4].transparent);assert.equal(v.materials[3].iridescence,0);const stats=v.update(batch),g=v.mesh.geometry;assert(stats.vehicleTriangles>0&&stats.vehicleDrawGroups<=VEHICLE_SURFACES.length);assert.equal(g.groups.reduce((n,a)=>n+a.count,0),g.drawRange.count);v.update(batch);assert.equal(v.mesh.geometry,g);v.update(null);assert(!v.mesh.visible);v.dispose();assert.equal(scene.children.length,0);});

// Real r180 loader parses the production vehicle assets and verifies that they replace the body only.
test('actual GLTFLoader parses 27 vehicle bodies and the bounded GLB scene preserves material roles and lifecycle',async()=>{
 const {COLLECTION}=await import('../src/vehicle-collection.js');const {VehicleAssetScene}=await import('../src/three-vehicle-assets.js');const {vehicleAssetURL}=await import('../src/vehicle-asset-mesh.js');const templates=new Map();
 for(const id of Object.keys(COLLECTION))for(const lod of [0,1,2]){const url=vehicleAssetURL(id,lod),b=await readFile(url),g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');let paint;g.scene.traverse(o=>{if(o.isMesh){assert(o.geometry.attributes.normal);assert(o.geometry.attributes.uv);if(o.material.name==='paint')paint=o;}});assert(paint?.material.isMeshPhysicalMaterial);templates.set(url.href,g);}
 const scene=new T.Scene();let cleared=false;const a=new VehicleAssetScene(scene,{load:async url=>templates.get(url.href),clear:()=>{cleared=true;}}),car={id:'VEH_CITY',pos:{x:2,z:3},color:'#aabbcc',finish:'matte'};a.begin(2,true,600000);assert(!a.draw(car,0,{},1,false));await new Promise(r=>setImmediate(r));assert(a.draw(car,.4,{roll:.03,braking:true},1,true));assert.equal(a.end().glbVehicleBodies,1);assert(!a.draw({...car,id:'VEH_CIVIC'},0,{},1,false));const slot=a.slots[0],paint=slot.materials.find(m=>m.name==='paint');assert(paint.roughness>.7);assert.equal(slot.root.position.x,2);assert.equal(slot.root.position.z,3);assert(slot.materials.find(m=>m.name==='tail').emissiveIntensity>0);a.begin(2,true,300000);assert(!a.draw(car,0,{},1,false));a.end();assert.equal(scene.children.length,0);a.dispose();assert(cleared);for(const g of templates.values())g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
});

test('professional body resolver prefers imported file, preserves fallback on load failure and tracks source',async()=>{
 const {VehicleAssetScene}=await import('../src/three-vehicle-assets.js');const {vehicleAssetURL}=await import('../src/vehicle-asset-mesh.js');const file=await readFile(vehicleAssetURL('VEH_CITY',1));const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');const external=new URL('https://example.invalid/qa-only.glb'),calls=[],scene=new T.Scene(),car={id:'VEH_CITY',pos:{x:0,z:0},color:'#aabbcc',finish:'metal'};const wait=()=>new Promise(r=>setImmediate(r));
 // Existing project shell is used as a test fixture only; no professional asset is certified by this test.
 for(const shouldFail of [false,true]){const a=new VehicleAssetScene(scene,{load:async url=>{calls.push(url.href);if(shouldFail&&url.href===external.href)throw Error('fixture failure');return gltf;},clear(){}},()=>external);a.begin(2,true,600000);assert(!a.draw(car,0,{},1,false));await wait();assert(a.draw(car,0,{},1,false));assert.equal(a.end().professionalVehicleBodies,shouldFail?0:1);a.dispose();assert.equal(scene.children.length,0);}
 assert.equal(calls.filter(x=>x===external.href).length,2);assert(calls.includes(vehicleAssetURL('VEH_CITY',1).href));gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
});

// Real Three geometry and perspective camera acceptance (requires the production dependency).
test('automotive cockpit geometry is consumable by Three and its eye follows the car',async()=>{const {drawCabin,cabinPose,cabinCamera}=await import('../src/automotive-interior.js');const {COLLECTION}=await import('../src/vehicle-collection.js');const scene=new T.Scene(),vehicles=new VehicleScene(scene,null);for(const id of Object.keys(COLLECTION)){const batch=createVehicleBatch(Mesh);batch.beginVehicle('#b5bdc5','metal');drawCabin(batch,id,cabinPose({steer:.4,rain:.7,time:.3}),{pos:{x:12,z:18},yaw:.7});const m=vehicles.update(batch);assert(m.vehicleTriangles>0);const spec=cabinCamera({id,pos:{x:12,z:18}},.7),camera=new T.PerspectiveCamera(78,1,.035,75);camera.position.set(...spec.position);camera.lookAt(...spec.target);camera.updateMatrixWorld(true);const forward=new T.Vector3(...spec.target).project(camera);assert(Math.abs(forward.x)<1e-5&&Math.abs(forward.y)<1e-5);assert(forward.z<1&&forward.z> -1);}vehicles.dispose();});

test('vehicle wet materials update in place, preserve mobile caps and avoid shader recompilation',()=>{const scene=new T.Scene(),v=new VehicleScene(scene,null);v.configure(3,false);v.light(1,0);const paint=v.materials[1],version=paint.version,dry=paint.roughness;v.light(.6,1,.8);assert(paint.roughness<dry);assert.equal(paint.version,version);assert.equal(v.light(.6,1,.8).vehicleWetness,1);v.configure(1,true);v.light(.6,1,.8);assert(paint.clearcoat<=.35);assert.equal(v.materials[3].iridescence,0);v.dispose();});

test('vehicle asset eviction disposes cold geometry without touching retained slots and reuses reordered slots',async()=>{
 const {VehicleAssetScene}=await import('../src/three-vehicle-assets.js');const {vehicleAssetURL}=await import('../src/vehicle-asset-mesh.js');const scene=new T.Scene(),released=new Map(),loader=new ThreeAssets({loadAsync:async url=>{const root=new T.Group(),g=new T.BoxGeometry(1,1,1),m=new T.MeshPhysicalMaterial({name:'paint'});g.addEventListener('dispose',()=>released.set(url,(released.get(url)||0)+1));root.add(new T.Mesh(g,m));return {scene:root};}}),a=new VehicleAssetScene(scene,loader,()=>null),car=id=>({id,pos:{x:0,z:0},color:'#aabbcc'}),wait=()=>new Promise(r=>setImmediate(r));
 const ids=['VEH_CITY','VEH_CIVIC','VEH_K3','VEH_K5','VEH_VIOS','VEH_FORTUNER','VEH_VF6','VEH_VF7','VEH_VF8'];
 for(const id of ids){a.begin(3,false,Infinity);a.draw(car(id),0,{},1,false);await wait();a.end();}
 a.begin(3,false,Infinity);assert(a.draw(car(ids[0]),0,{},1,false));assert(a.draw(car(ids[1]),0,{},1,false));a.end();const roots=a.slots.map(s=>s.root),created=a.created;
 a.begin(3,false,Infinity);assert(a.draw(car(ids[1]),0,{},1,false));assert(a.draw(car(ids[0]),0,{},1,false));a.end();assert.equal(a.created,created);assert.equal(a.slots[0].root,roots[1]);
 a.begin(3,true,600000);assert(a.draw(car(ids[0]),0,{},1,false));const metrics=a.end();await wait();assert(metrics.vehicleAssetsCached<=6);assert.equal(scene.children.length,1);assert(!released.has(vehicleAssetURL(ids[0],1).href));assert(released.size>=3);a.dispose();await wait();assert.equal(scene.children.length,0);assert.equal(loader.cache.size,0);
});

test('actual Three avatar applies the same distance-driven pose used by the fallback mesh',async()=>{
 const {applyAvatarMotion}=await import('../src/three-character.js');
 const {motionPose}=await import('../src/avatar.js');
 const rig=createAvatarRig(DEFAULT_AVATAR,18);
 const gait={mode:'walk',distanceGait:true,phase:2.56,speed:1.5,blend:1};
 applyAvatarMotion(rig,gait,18);
 const expected=motionPose(gait,18);
 assert(Math.abs(rig.bones[0].position.y-(JOINTS[0][3]+expected.bob))<1e-7);
 for(let i=0;i<rig.bones.length;i++){
   const reference=new T.Quaternion().setFromEuler(new T.Euler(...expected.rot[i],'XYZ'));
   assert(1-Math.abs(rig.bones[i].quaternion.dot(reference))<1e-9);
 }
 rig.root.updateMatrixWorld(true);
 rig.mesh.skeleton.update();
 assert(rig.mesh.skeleton.boneMatrices.every(Number.isFinite));
 rig.dispose();
});

test('Metro uses finite real Three geometry, three distinct LODs, shared train assets and releases ownership',async()=>{
 const {MetroScene}=await import('../src/three-metro.js');
 const {STATIONS}=await import('../src/metro-layout.js');
 const scene=new T.Scene(),metro=new MetroScene(scene),counts=[];
 for(const lod of [0,1,2]){
  const model=metro.makeTrain(lod);
  let count=0;
  model.body.traverse(o=>{if(o.isMesh)count+=o.geometry.attributes.position.count/3;});
  counts.push(count);
 }
 assert(counts[0]>counts[1]&&counts[1]>counts[2]);
 for(const s of STATIONS)metro.makeStation(s,1);
 metro.makeTrack(4);metro.makeDepot();
 const a=metro.instantiateTrain(0),b=metro.instantiateTrain(0);
 assert.equal(a.cars[0].car.children[0].children[0].geometry,b.cars[0].car.children[0].children[0].geometry);
 for(const geometry of metro.geometry.values())for(const n of geometry.attributes.position.array)assert(Number.isFinite(n));
 let released=0;for(const g of metro.geometry.values())g.addEventListener('dispose',()=>released++);
 metro.dispose();assert(released>20);assert.equal(metro.geometry.size,0);assert.equal(scene.children.length,0);
});

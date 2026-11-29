import {undergroundPose} from './underground.js';
import {metroPassengerPose} from './metro.js';
import {passengerPose} from './aviation.js';
import {aboardVessel} from './maritime.js';
import {pierHeight} from './maritime-chart.js';
import {immersion,tide} from './coastal-water.js';
import {pedestrianHeight} from './regional-world.js';
import {characterScale} from './human-mesh.js';
import {isCabinVehicle} from './vehicle-collection.js';
import * as T from 'three';
import {JOINTS,MODES,NPC_MODES,ACTIVITY_MODES,DURATIONS,pose,cachedParts,bindGeometry,avatarOf,npcAvatar,npcWardrobe,visualAge,appearanceAgeKey,motionPose} from './avatar.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {characterGeometryData,chooseCharacterLOD,TEMPLATE_KEYS,templateKey,templateAppearance} from './character-model.js';
import {ClipPlayer} from './three-assets.js';
import {npcWorld,npcAge} from './social.js';
import {calendar} from './life.js';
import {activeVehicle} from './transport-state.js';
const stageAge=age=>({young:18,mature:40,senior:55,elder:75})[visualAge(age)];
export function makeAvatarClips(age){return [...MODES,...NPC_MODES,...ACTIVITY_MODES].map(name=>{const duration=DURATIONS[name],steps=16,times=Array.from({length:steps+1},(_,i)=>duration*i/steps),samples=times.map((_,i)=>pose(name,2*Math.PI*i/steps,age)),tracks=[];for(let j=0;j<JOINTS.length;j++){const values=[];for(const s of samples){const q=new T.Quaternion().setFromEuler(new T.Euler(...s.rot[j],'XYZ'));values.push(q.x,q.y,q.z,q.w);}tracks.push(new T.QuaternionKeyframeTrack(`.bones[${JOINTS[j][0]}].quaternion`,times,values));}tracks.push(new T.VectorKeyframeTrack('.bones[hips].position',times,samples.flatMap(s=>[0,JOINTS[0][3]+s.bob,0])));return new T.AnimationClip(name,duration,tracks);});}
// Rigid skin weights keep the stylized garment pieces attached to their anatomical joints.
const clipCache=new Map();
function sharedClips(age){const key=stageAge(age);if(!clipCache.has(key))clipCache.set(key,makeAvatarClips(key));return clipCache.get(key);}
// Fixed-size original GLB templates; the same named joints drive all customized geometry.
const templates=new Map();let templatePromise=null;
export function registerAvatarTemplate(key,gltf){let mesh;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});if(!TEMPLATE_KEYS.includes(key)||!mesh||mesh.skeleton.bones.length!==JOINTS.length||mesh.skeleton.bones.some((b,i)=>b.name!==JOINTS[i][0]))throw Error('Invalid avatar GLB skeleton');templates.set(key,gltf.scene);}
export function loadAvatarTemplates(){if(!templatePromise){const loader=new GLTFLoader();templatePromise=Promise.allSettled(TEMPLATE_KEYS.map(async key=>registerAvatarTemplate(key,await loader.loadAsync(new URL('./assets/characters/'+key+'.glb',import.meta.url).href))));}return templatePromise;}
export const avatarTemplateCount=()=>templates.size;
function customGeometry(appearance,age,low){const d=characterGeometryData(appearance,age,low),g=new T.BufferGeometry();for(const name of ['position','normal','color'])g.setAttribute(name,new T.BufferAttribute(d[name],3));g.setIndex(new T.BufferAttribute(d.index,1));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(d.skinIndex,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(d.skinWeight.slice(),4));return g;}
export function createAvatarRig(appearance,age=18,low=false){const key=templateKey(appearance,low),template=templates.get(key);let root,mesh,bones,g,material;
 if(template){root=clone(template);root.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});bones=mesh.skeleton.bones;const base=templateAppearance(appearance.body),same=appearanceAgeKey(age)==='young'&&Object.keys(base).every(k=>base[k]===appearance[k]);g=same?mesh.geometry.clone():customGeometry(appearance,age,low);material=mesh.material.clone();mesh.geometry=g;mesh.material=material;}
 else{g=customGeometry(appearance,age,low);bones=JOINTS.map(([name,,x,y,z])=>{const b=new T.Bone();b.name=name;b.position.set(x,y,z);return b;});for(let i=1;i<bones.length;i++)bones[JOINTS[i][1]].add(bones[i]);material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});mesh=new T.SkinnedMesh(g,material);mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));root=new T.Group();root.add(mesh);}
 mesh.normalizeSkinWeights();mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;const player=new ClipPlayer(mesh,sharedClips(age));player.play('idle',0);return {root,mesh,bones,player,source:template?'GLB':'procedural fallback',dispose(){player.dispose();mesh.skeleton.dispose();g.dispose();material.dispose();}};}
export function applyAvatarMotion(rig,motion,age) {
 const {rot,bob}=motionPose(motion,age);
 for(let i=0;i<rig.bones.length;i++){
  const [x,y,z]=rot[i];
  rig.bones[i].rotation.set(x,y,z,'XYZ');
 }
 rig.bones[0].position.y=JOINTS[0][3]+bob;
}

export class CharacterScene{constructor(scene){this.scene=scene;this.actors=new Map();this.last=null;this.wasActive=false;if(typeof window!=='undefined')loadAvatarTemplates();}
 remove(id){const a=this.actors.get(id);if(a){this.scene.remove(a.rig.root);a.rig.dispose();this.actors.delete(id);}}
 update(state,motion={},renderer){const now=performance.now(),active=renderer.presentationActive!==false,dt=this.last===null||!active||!this.wasActive?0:Math.min(.25,Math.max(0,(now-this.last)/1000));this.last=now;this.wasActive=active;const seen=new Set();const update=(id,pos,appearance,age,low,yaw,mode,npcFrame=null,descriptor=null)=>{seen.add(id);const key=JSON.stringify(appearance)+':'+appearanceAgeKey(age)+':'+low+':'+templates.has(templateKey(appearance,low));let a=this.actors.get(id);if(a?.key!==key){this.remove(id);const rig=createAvatarRig(appearance,age,low);a={key,rig,low};this.actors.set(id,a);this.scene.add(rig.root);}a.lastSeen=now;const {rig}=a;rig.root.visible=true;const point=(id==='player'&&aboardVessel(state.maritime)?pos:descriptor?.characterPos)||pos;rig.root.position.set(point.x,pedestrianHeight(point.x,point.z)+.08,point.z);rig.root.rotation.y=descriptor?.characterYaw??yaw??0;rig.root.scale.setScalar(characterScale(age));
 const aboard=id==='player'?aboardVessel(state.maritime):npcFrame?.marineAboard?state.maritime?.ships.ferry:null;
 const crossing=id==='player'?state.maritime?.passenger?.phase:npcFrame?.marinePhase;
 if(aboard){
  const deck=aboard.kind==='ferry'?1.15:.65;
  if((crossing==='aboard'||!crossing)&&aboard.kind==='ferry'){
   const offset=id==='player'?-1.57:1.57;
   rig.root.position.x+=Math.cos(aboard.yaw)*offset;rig.root.position.z-=Math.sin(aboard.yaw)*offset;
  }
  rig.root.position.y=(crossing&&crossing!=='aboard'&&crossing!=='boatMooring'?pierHeight(point.x,point.z)??tide(state.minutes)+deck:tide(state.minutes)+deck)+.08;
 }
 const metro=id==='player'?(undergroundPose(state,renderer.airFraction??0)||metroPassengerPose(state,'player',renderer.airFraction??0)):npcFrame?.metro&&npcFrame.pos?.layer?npcFrame.pos:null;
 if(metro){
  rig.root.position.set(metro.x,metro.y+.04,metro.z);rig.root.rotation.y=metro.yaw||0;
  const stage=(id==='player'?(state.underground?.journey||state.metro.journey):[state.metro?.npc,...(state.metro?.npcs||[]),state.underground?.npc,...(state.underground?.npcs||[])].find(n=>n?.id===id)?.journey)?.stage;
  rig.player.play(stage==='aboard'?'sit':stage==='waiting'?'idle':'walk',.2);rig.player.update(dt);
  return;
 }
 const flying=id==='player'?passengerPose(state,renderer.airFraction??0):null;
 if(flying){
  const seated=state.aviation.journey.stage==='aboard';
  rig.root.visible=!seated;
  if(!seated){rig.root.position.set(flying.x,flying.y+.04,flying.z);rig.root.rotation.y=flying.yaw;rig.player.play('walk',.2);rig.player.update(dt);}
  return;
 }
 const wet=aboard||npcFrame?.vehicleId?0:immersion(point,state.minutes);
 rig.root.rotation.x=0;
 if(wet>.54){
  const wave=now*.005,stroke=Math.sin(wave);
  rig.root.position.y=tide(state.minutes)-.25+Math.sin(wave*2)*.035;
  rig.root.rotation.x=1.19;
  const bones=Object.fromEntries(rig.bones.map(b=>[b.name,b]));
  for(const [side,direction] of [['L',1],['R',-1]]){
   if(bones['arm'+side])bones['arm'+side].rotation.set(-1.45+stroke*direction*1.06,0,direction*.27);
   if(bones['forearm'+side])bones['forearm'+side].rotation.x=-.34-Math.max(0,stroke*direction)*.5;
   if(bones['leg'+side])bones['leg'+side].rotation.x=stroke*direction*.36;
  }
  return;
 }
 if(wet)rig.root.position.y-=wet*.23;
 if(Number.isFinite(npcFrame?.airLevel))rig.root.position.y=npcFrame.airLevel+.04;
 if(descriptor?.distanceGait){applyAvatarMotion(rig,descriptor,age);return;}rig.player.play(mode,.18);if(npcFrame){rig.player.current?.setEffectiveTimeScale(npcFrame.active?(mode==='walk'?npcFrame.walkRate:mode==='ride'?(npcFrame.vehicleId==='VEH_MOTO'?0:1):1):0);rig.player.update(npcFrame.active?dt:0);if(npcFrame.umbrella&&!npcFrame.vehicleId){rig.bones.find(b=>b.name==='armR')?.rotation.set(-.24,0,0);rig.bones.find(b=>b.name==='forearmR')?.rotation.set(-1.45,0,0);}}else{rig.player.current?.setEffectiveTimeScale(mode==='ride'?(activeVehicle(state)?.id==='VEH_MOTO'?0:Math.min(2.5,Math.max(0,(motion.vehicle?.speed||0)/6))):1);rig.player.update(dt);}};
 if(!renderer.cockpitActive&&(motion.boarding||(!activeVehicle(state)||activeVehicle(state)?.id==='VEH_MOTO')&&!state.transitVisual))update('player',state.pos,avatarOf(state),calendar(state).age,chooseCharacterLOD(renderer.quality,renderer.camera.zoom,renderer.unit,this.actors.get('player')?.low),motion.yaw,(state.riding||activeVehicle(state)?.id==='VEH_MOTO')?'ride':MODES.includes(motion.mode)?motion.mode:'idle',null,motion);
 for(const n of renderer.npcFrame||npcWorld(state.minutes,state)){if(n.inside||renderer.mobileBudget&&n.ambient&&!n.coastal&&!n.metro)continue;if(!n.characterMotion?.boarding&&n.vehicleId&&(n.busPassenger||isCabinVehicle(n.vehicleId)||!renderer.mobilityActors?.has(n.id)))continue;const p=renderer.project(n.pos.x,pedestrianHeight(n.pos.x,n.pos.z)+1,n.pos.z);if(p.x< -25||p.x>renderer.width+25||p.y< -25||p.y>renderer.height+25)continue;update(n.id,n.pos,npcAvatar(n.npc,npcWardrobe(n)),n.ambient?n.npc.age:npcAge(n.npc,state.minutes),chooseCharacterLOD(renderer.quality,renderer.camera.zoom,renderer.unit,this.actors.get(n.id)?.low),n.yaw,n.mode||(n.moving?'walk':'idle'),n.mode?n:null,n.characterMotion);}
 for(const [id,a] of this.actors)if(!seen.has(id)){if(id==='player'||id.startsWith('BG_')||now-a.lastSeen>6000||this.actors.size>seen.size+16)this.remove(id);else a.rig.root.visible=false;}return seen.size;}
 dispose(){for(const id of [...this.actors.keys()])this.remove(id);}}

import {EconomyScene} from './three-economy.js';
import * as undergroundLayout from './underground-layout.js';
import {undergroundEngine,undergroundPose} from './underground.js';
import {createMetroScene} from './three-metro.js';
const UndergroundScene=createMetroScene(undergroundLayout,undergroundEngine);
import {MetroScene} from './three-metro.js';
import {metroPassengerPose} from './metro.js';
import {streamView,chunkDistance} from './view-streaming.js';
import {passengerPose} from './aviation.js';
import {AviationScene} from "./three-aviation.js";
import {MaritimeScene} from './three-maritime.js';
import {naturalTree} from './coastal-nature.js';
import {OceanSurface} from './three-ocean.js';
import {groundHeight} from './regional-world.js';
import {ThreeEmergency} from './three-emergency.js';
import {VehiclePressure,vehicleRenderBudget} from './vehicle-optimization.js';
import {cabinCamera,supportsCockpit} from './automotive-interior.js';
import {activeVehicle} from './transport-state.js';
import {VehicleScene} from './three-vehicles.js';
import {ThreeRiver} from './three-river.js';
import {windowLighting} from './atmosphere-detail.js';
import {predictCamera,lodForZoom} from './visual-fidelity.js';
import {renderScale,pixelBudget,chunkGroups,ShadowScheduler} from './performance.js';
import {ThreeAtmosphere} from './three-weather.js';
import {atmosphereLighting,weatherAt} from './weather.js';
import {CharacterScene,avatarTemplateCount} from './three-character.js';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {Renderer,Mesh,chunks,viewChunks,totalChunks,chunkVisible,makeChunk} from './renderer.js';
import {urbanTree} from './city-architecture.js';
import {graphicsConfig,ResolutionController,sunLighting} from './graphics.js';
import {MATERIALS,meshArrays,cameraSpec,treeBatches,texturePixels} from './three-bridge.js';
import {ThreeAssets} from './three-assets.js';
export function geometryFromArrays(data){const g=new T.BufferGeometry();for(const [name,size] of [['position',3],['normal',3],['color',3],['uv',2]])g.setAttribute(name,new T.BufferAttribute(data[name],size));g.setIndex(new T.BufferAttribute(data.index,1));for(const a of data.groups)g.addGroup(a.start,a.count,a.materialIndex);g.computeBoundingBox();g.computeBoundingSphere();return g;}
export function syncCamera(cam,spec){cam.left=-spec.halfWidth;cam.right=spec.halfWidth;cam.top=spec.halfHeight;cam.bottom=-spec.halfHeight;cam.near=spec.near;cam.far=spec.far;cam.position.set(...spec.position);cam.lookAt(...spec.target);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);}
const macroChunks=chunkGroups(chunks);
function texture(kind){const size=128,t=new T.DataTexture(texturePixels(kind,size),size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.repeat.setScalar(kind===2?.85:kind===5?1.5:2);t.needsUpdate=true;return t;}
function mesh(raw,materials,ao,grouped=true){const m=new T.Mesh(geometryFromArrays(meshArrays(raw,{ao,grouped,windowLighting:true})),materials);m.castShadow=m.receiveShadow=true;return m;}
export class ThreeRenderer extends Renderer{
 constructor(canvas,prefs){super(canvas,{defer:true});this.engine=`Three.js r${T.REVISION} · WebGL 2`;this.isThree=true;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:prefs.quality>=2&&!prefs.eco?'high-performance':'low-power'});if(!this.gl)throw Error('WebGL 2 unavailable');this.web=new T.WebGLRenderer({canvas,context:this.gl,alpha:false,antialias:false});this.web.outputColorSpace=T.SRGBColorSpace;this.web.toneMapping=T.ACESFilmicToneMapping;this.web.toneMappingExposure=1.1;this.web.shadowMap.type=T.PCFShadowMap;this.scene=new T.Scene();this.ocean=new OceanSurface(this.scene);this.maritime=new MaritimeScene(this.scene);this.economyScene=new EconomyScene(this.scene);this.aviation=new AviationScene(this.scene);this.metro=new MetroScene(this.scene);this.underground=new UndergroundScene(this.scene);this.emergency=new ThreeEmergency(this.scene);this.vehicles=new VehicleScene(this.scene,this.web);this.riverSurface=new ThreeRiver(this.scene);this.atmosphere=new ThreeAtmosphere(this.scene);this.characters=new CharacterScene(this.scene);this.view=new T.OrthographicCamera();this.cabinView=new T.PerspectiveCamera(78,1,.035,85);this.cabinProjectPoint=new T.Vector3();this.ambient=new T.HemisphereLight(0xffffff,0x889278,1);this.sun=new T.DirectionalLight(0xffffff,2);this.scene.add(this.ambient,this.sun,this.sun.target);this.scene.background=new T.Color();this.textures=MATERIALS.map((_,i)=>i===3||i===4?null:texture(i));this.materials=MATERIALS.map(p=>new T.MeshStandardMaterial({name:p.name,roughness:p.roughness,metalness:p.metalness,vertexColors:true,side:T.DoubleSide}));this.materials.push(new T.MeshStandardMaterial({name:"Building windows",roughness:.22,metalness:.12,vertexColors:true,side:T.DoubleSide}));this.textures.push(null);this.dynamicMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});this.dynamic=new T.Mesh(new T.BufferGeometry(),this.dynamicMaterial);this.dynamic.frustumCulled=false;this.dynamic.castShadow=this.dynamic.receiveShadow=true;this.scene.add(this.dynamic);this.dynamicCapacity=0;this.treeGeo=new Map();this.resolution=new ResolutionController();this.shadowScheduler=new ShadowScheduler();this.web.shadowMap.autoUpdate=false;this.maxBuffer=Math.min(this.web.capabilities.maxTextureSize,this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE));this.assets=new ThreeAssets();this.assetStatus='Đang tải GLB';this.lastStamp=null;this.previousCamera=null;this.chunkStamp=null;this.lodLow=true;this.configure(prefs);this.benchPlaceholder();this.assets.instance(new URL('./assets/bench.glb',import.meta.url)).then(({scene})=>{if(this.disposed)return;this.scene.remove(this.bench);this.bench.geometry.dispose();this.bench=scene;scene.position.set(23.6,0,58.9);scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});this.scene.add(scene);this.assetStatus='GLB · GLTFLoader đã tải';}).catch(()=>{if(!this.disposed)this.assetStatus='GLB lỗi · mô hình thay thế';});}
 benchPlaceholder(){const m=new Mesh();m.box(23.6,.35,58.9,1.6,.12,.52,'#987754');m.box(23.6,.52,58.68,1.6,.55,.12,'#987754');for(const x of [-.62,.62])m.box(23.6+x,.05,58.9,.13,.35,.45,'#434b4e');this.bench=mesh(new Float32Array(m.v),this.materials,this.cfg.ao);this.scene.add(this.bench);}
 freeEntry(e){this.releasedChunks=(this.releasedChunks||0)+1;this.scene.remove(e.root);e.building.geometry.dispose();for(const i of e.instances)i.dispose();}
 clearChunks(){for(const e of this.cache.values())this.freeEntry(e);this.cache.clear();for(const g of this.treeGeo.values())g.dispose();this.treeGeo.clear();}
 configure(prefs){this.vehicleGovernor??=new VehiclePressure();this.vehicleGovernor.reset();this.vehicleLastFrame=null;const old=this.cfg;this.prefs=prefs;this.quality=prefs.quality;this.cfg=graphicsConfig(prefs);this.resolution.reset();this.lastStamp=null;this.shadowScheduler.reset();this.previousCamera=null;this.chunkStamp=null;if(old&&old.ao!==this.cfg.ao)this.clearChunks();for(const t of this.textures)if(t){const a=Math.min(this.web.capabilities.getMaxAnisotropy(),[1,2,4,8][this.quality]);if(t.anisotropy!==a){t.anisotropy=a;t.needsUpdate=true;}}for(let i=0;i<this.materials.length;i++){const m=this.materials[i],map=this.cfg.detail?this.textures[i]:null;if(m.map!==map){m.map=map;m.needsUpdate=true;}}const size=Math.min(this.cfg.shadow,this.web.capabilities.maxTextureSize,4096);this.shadowSize=size;this.web.shadowMap.enabled=!!size;this.sun.castShadow=!!size;const sh=this.sun.shadow;if(size&&(sh.mapSize.x!==size||sh.mapSize.y!==size)){sh.map?.dispose();sh.map=null;sh.mapSize.set(size,size);}if(!size&&sh.map){sh.map.dispose();sh.map=null;}sh.bias=-.00015;sh.normalBias=.025;sh.radius=2;if(!old||old.bloom!==this.cfg.bloom||old.aa!==this.cfg.aa)this.setupPost();}
 setupPost(){this.disposePost();this.postSize=null;if(!(this.cfg.bloom||this.cfg.aa))return;try{this.composer=new EffectComposer(this.web);this.renderPass=new RenderPass(this.scene,this.view);this.composer.addPass(this.renderPass);if(this.cfg.bloom){this.bloom=new UnrealBloomPass(new T.Vector2(1,1),.22,.38,.9);this.composer.addPass(this.bloom);}this.output=new OutputPass();this.composer.addPass(this.output);if(this.cfg.aa){this.fxaa=new ShaderPass(FXAAShader);this.composer.addPass(this.fxaa);}this.postFailed=false;}catch(e){console.warn('Three post-processing disabled:',e);this.disposePost();this.postFailed=true;}}
 disposePost(){if(this.composer){for(const p of this.composer.passes)p.dispose?.();this.composer.dispose();}this.composer=this.fxaa=this.bloom=this.renderPass=this.output=null;}
 resize(){const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight),dpr=Math.min(globalThis.devicePixelRatio||1,this.cfg.dpr,this.mobileBudget?.dpr??Infinity)*this.resolution.scale,scale=renderScale(w,h,dpr,this.maxBuffer,Math.min(this.mobileBudget?.pixels??Infinity,pixelBudget(this.quality,this.prefs.eco)));this.width=w;this.height=h;this.unit=Math.min(w/100,h/61)*this.camera.zoom;if(this.lastSize!==`${w}:${h}:${scale}`){this.lastSize=`${w}:${h}:${scale}`;this.web.setPixelRatio(scale);this.web.setSize(w,h,false);}if(this.composer&&this.postSize!==`${w}:${h}:${scale}`){this.postSize=`${w}:${h}:${scale}`;this.composer.setPixelRatio(scale);this.composer.setSize(w,h);this.fxaa?.material.uniforms.resolution.value.set(1/this.canvas.width,1/this.canvas.height);}}
 treeGeometry(type,low){const key=type+':'+low;if(!this.treeGeo.has(key)){const m=new Mesh();(type>=3?naturalTree:urbanTree)(m,0,0,type,low);this.treeGeo.set(key,geometryFromArrays(meshArrays(new Float32Array(m.v),{ao:this.cfg.ao,grouped:type<3})));}return this.treeGeo.get(key);}
 makeEntry(c,low){const streetTrees=[],parts=(c.members||[c]).map(part=>makeChunk(part,low,{streetTrees,ocean:true})),data=parts.length===1?parts[0]:new Float32Array(parts.reduce((n,p)=>n+p.length,0));if(parts.length>1){let offset=0;for(const part of parts){data.set(part,offset);offset+=part.length;}}const root=new T.Group(),building=mesh(data,this.materials,this.cfg.ao),instances=[];root.add(building);for(const [type,trees] of treeBatches(streetTrees).entries()){if(!trees?.length)continue;const inst=new T.InstancedMesh(this.treeGeometry(type,low),type>=3?this.materials[6]:this.materials,trees.length),matrix=new T.Matrix4();trees.forEach((t,i)=>inst.setMatrixAt(i,matrix.makeTranslation(t.x,t.y??0,t.z)));inst.userData.windTrees=trees;inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();inst.castShadow=inst.receiveShadow=true;root.add(inst);instances.push(inst);}root.visible=false;this.scene.add(root);return {root,building,instances,count:streetTrees.length};}
 project(x,y,z){if(!this.cockpitActive)return super.project(x,y,z);const p=this.cabinProjectPoint.set(x,y,z).project(this.cabinView);if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)||p.z>1||p.z< -1)return {x:-1e6,y:-1e6};return {x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2};}
 activeChunks(){
 const now=performance.now(),threshold=.78-(this.cfg.detail-1)*.12;this.lodLow=this.quality===0||lodForZoom(this.camera.zoom,this.lodLow,threshold);const low=this.cockpitActive||this.lodLow,wide=low&&(this.cockpitActive||this.camera.zoom<.86);
 const {x,z,yaw,pitch,zoom}=this.camera;
 const stamp=this.cockpitActive?null:[x,z,yaw,pitch,zoom,this.width,this.height,this.unit].join(':');
 const previous=stamp&&this.visibleChunks?.stamp===stamp?this.visibleChunks:null;
 const visible=previous?.visible??viewChunks(this.camera,this.width,this.height,this.unit).filter(c=>this.cockpitActive?Math.hypot(Math.max(c.x-this.cabinView.position.x,0,this.cabinView.position.x-c.x-c.w),Math.max(c.z-this.cabinView.position.z,0,this.cabinView.position.z-c.z-c.d))<=this.cabinView.far:chunkVisible(c,(x,y,z)=>this.project(x,y,z),this.width,this.height,80));
 const ids=previous?.ids??new Set(visible.map(c=>c.id));
 this.visibleChunks=stamp?{stamp,visible,ids}:null;
 const selected=wide?[...macroChunks.filter(c=>c.members.some(m=>ids.has(m.id))),...visible.filter(c=>c.regional)]:visible;
 const desired=c=>low||(!c.members&&zoom>1.4&&Math.sqrt(chunkDistance(c,this.camera))>Math.max(35,Math.hypot(this.width,this.height)/this.unit*.58));
 const prev=this.previousCamera,pred=predictCamera(this.camera,prev?.camera,(now-(prev?.now??now))/1000);
 this.previousCamera={camera:{...this.camera},now};
 let prefetch=[];
 if(!this.cockpitActive&&Math.hypot(pred.x-x,pred.z-z)>1){
  const shift=this.project(pred.x,0,pred.z),dx=shift.x-this.width/2,dy=shift.y-this.height/2;
  const future=viewChunks(pred,this.width,this.height,this.unit).filter(c=>!ids.has(c.id)&&chunkVisible(c,(x,y,z)=>{const p=this.project(x,y,z);return {x:p.x-dx,y:p.y-dy};},this.width,this.height,100));
  const futureIds=new Set(future.map(c=>c.id));
  prefetch=(wide?[...macroChunks.filter(c=>!selected.includes(c)&&c.members.some(m=>futureIds.has(m.id))),...future.filter(c=>c.regional)]:future).sort((a,b)=>chunkDistance(a,pred)-chunkDistance(b,pred));
 }
 const limit=this.prefs.eco||this.quality===0?52:this.quality===1?64:80,capacity=limit+12;
 const stream=streamView(this.cache,selected.map(chunk=>({chunk,low:desired(chunk)})),{camera:this.camera,limit,capacity,prefetch,create:(chunk,detail)=>this.makeEntry(chunk,detail),release:entry=>this.freeEntry(entry)});
 for(const e of this.cache.values())e.root.visible=false;
 for(const e of stream.entries)e.root.visible=true;
 this.shadowKey=[...stream.active].sort().join('|');
 this.metrics={visible:visible.length,loaded:this.cache.size,total:totalChunks,low,batches:stream.entries.length,cacheLimit:capacity,instances:stream.entries.reduce((n,e)=>n+e.count,0),preloaded:this.cache.size-stream.entries.length,pending:stream.pending,releasedChunks:this.releasedChunks||0,prepareMs:stream.prepareMs,chunkBuilds:stream.built,streamReady:stream.ready,selectedChunks:stream.selected};
 return stream.entries;
 }
 updateDynamic(raw){
  const count=raw.length/6;
  if(!count){this.dynamic.geometry.setDrawRange(0,0);return;}
  if(!this.dynamicBuffers||count>this.dynamicCapacity){
   this.dynamicCapacity=Math.max(256,2**Math.ceil(Math.log2(count)));
   this.dynamic.geometry.dispose();
   const g=new T.BufferGeometry(),buffers={stream:new Float32Array(this.dynamicCapacity*10)};
   for(const name of ['position','normal','color']){
    buffers[name]=new Float32Array(this.dynamicCapacity*3);
    g.setAttribute(name,new T.BufferAttribute(buffers[name],3).setUsage(T.DynamicDrawUsage));
   }
   buffers.index=new Uint32Array(this.dynamicCapacity);
   g.setIndex(new T.BufferAttribute(buffers.index,1).setUsage(T.DynamicDrawUsage));
   this.dynamic.geometry=g;
   this.dynamicBuffers=buffers;
  }
  meshArrays(raw,{grouped:false,ao:this.cfg.ao,withUV:false,buffers:this.dynamicBuffers});
  const g=this.dynamic.geometry;
  for(const a of [...Object.values(g.attributes),g.index]){
   a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true;
  }
  g.setDrawRange(0,count);
 }
 lighting(minutes){const l=atmosphereLighting(this.weather?.minutes??minutes,this.weather);this.atmosphere.updateSky(l.palette);Object.assign(this.metrics,this.vehicles.light(l.day,this.weatherEffects===false?0:this.weather?.wetness||0,this.weather?.cloud||0));this.web.toneMappingExposure=l.exposure;this.ambient.color.setRGB(...l.sky,T.SRGBColorSpace);this.ambient.groundColor.setRGB(...l.ground,T.SRGBColorSpace);this.ambient.intensity=.52+l.ambient*1.46;this.sun.color.setRGB(...l.sun,T.SRGBColorSpace);this.sun.intensity=l.strength*1.85;this.sun.shadow.intensity=.88-(this.weather?.cloud||0)*.35;this.sun.shadow.radius=(this.quality>=2?2:1.25)+(this.weather?.cloud||0)*1.5;this.sun.castShadow=!!this.shadowSize&&l.day>.04;const extent=Math.ceil(Math.max(34,Math.min(270,Math.hypot(this.width,this.height)/this.unit*.85+18))/4)*4,c=this.sun.shadow.camera,texel=2*extent/Math.max(1,this.shadowSize||1024);const dir=new T.Vector3(...l.dir).normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize(),anchor=new T.Vector3(this.camera.x,0,this.camera.z);if(right.lengthSq()>.1){anchor.addScaledVector(right,Math.round(anchor.dot(right)/texel)*texel-anchor.dot(right));anchor.addScaledVector(up,Math.round(anchor.dot(up)/texel)*texel-anchor.dot(up));}this.sun.target.position.copy(anchor);this.sun.position.copy(anchor).addScaledVector(dir,360);c.left=c.bottom=-extent;c.right=c.top=extent;c.near=1;c.far=720;c.updateProjectionMatrix();this.materials[3].emissiveIntensity=0;this.materials[7].emissive.setRGB(1,.61,.25);this.materials[7].emissiveIntensity=windowLighting(this.weather?.minutes??minutes,1-l.day);}
 render(state,path=[],motion,t=0){if(this.gl.isContextLost())return;this.resize();const driven=activeVehicle(state);this.cockpitActive=!!this.cockpitRequested&&supportsCockpit(driven?.id);if(this.cockpitActive){const spec=cabinCamera(driven,motion?.yaw??driven.yaw);this.cabinView.aspect=this.width/this.height;this.cabinView.far=this.mobileBudget?45:75;const elevation=groundHeight(driven.pos.x,driven.pos.z);spec.position[1]+=elevation;spec.target[1]+=elevation;this.cabinView.position.set(...spec.position);this.cabinView.lookAt(...spec.target);this.cabinView.updateProjectionMatrix();this.cabinView.updateMatrixWorld(true);}const alxPassenger=this.airFocus??undergroundPose(state,this.airFraction??0)??metroPassengerPose(state,'player',this.airFraction??0)??passengerPose(state,this.airFraction??0);this.cameraElevation=this.floorView==='B2'?-11:alxPassenger&&Math.hypot(this.camera.x-alxPassenger.x,this.camera.z-alxPassenger.z)<21?alxPassenger.y:groundHeight(this.camera.x,this.camera.z);syncCamera(this.view,cameraSpec(this.camera,this.width,this.height,this.unit,this.cameraElevation));const activeView=this.cockpitActive?this.cabinView:this.view;this.vehicleFrustum??=new T.Frustum();this.vehicleFrustumMatrix??=new T.Matrix4();this.vehicleSphere??=new T.Sphere();this.vehicleFrustum.setFromProjectionMatrix(this.vehicleFrustumMatrix.multiplyMatrices(activeView.projectionMatrix,activeView.matrixWorldInverse));this.vehiclePressureLevel=Math.max(this.vehicleGovernor?.level??0,this.mobileBudget?.pixels<=300000?2:this.mobileBudget?.pixels<=430000?1:0);this.vehicleRenderPolicy=vehicleRenderBudget(!!this.mobileBudget,this.quality,this.mobileBudget?.pixels,this.vehiclePressureLevel);const entries=this.activeChunks();this.vehicles.configure(this.quality,!!this.mobileBudget);this.vehicles.beginAssets(this.quality,!!this.mobileBudget,this.mobileBudget?.pixels,this.vehiclePressureLevel);this.updateDynamic(this.dynamicGeometry(state,path,motion,t,{separateActors:true}));Object.assign(this.metrics,this.vehicles.update(this.vehicleBatch),this.vehicles.endAssets(),{vehicleLOD:this.vehicleLODCounts});Object.assign(this.metrics,this.emergency.update(this.incidentFrame,this.fireVehicle,this,activeView,this.waterTime??t));const actors=this.characters.update(state,motion,this);this.lighting(state.minutes);this.ocean.update(this.camera,this.weather,this.mobilityMinute??state.minutes,this.waterTime??t,!!this.mobileBudget,driven?null:state.pos);this.metrics.oceanTriangles=this.ocean.triangles;Object.assign(this.metrics,this.economyScene.update(state,this),this.maritime.update(state,this,this.waterTime??t),this.aviation.update(state,this,t),this.metro.update(state,this,t));this.riverSurface.update(this,this.waterTime??t,state.minutes);Object.assign(this.metrics,this.atmosphere.update(this.weather||weatherAt(state.minutes),this,state,motion,entries,t));const undergroundView=this.floorView==='B2'||this.floorView!=='surface'&&!!undergroundPose(state);
this.underground.root.visible=undergroundView;
let hiddenSurface=[];
if(undergroundView){
 this.underground.update({...state,metro:state.underground},this,t);
 hiddenSurface=this.scene.children.filter(o=>o!==this.underground.root&&![...this.characters.actors.values()].some(a=>a.rig.root===o&&o.position.y<0)&&!o.isLight&&o.visible).map(o=>[o,o.visible]);
 for(const [o] of hiddenSurface)o.visible=false;
 this.ambient.intensity=2.2;this.sun.intensity=.15;
}else this.underground.root.visible=false;
const shadowRefresh=this.shadowScheduler.update(performance.now(),this.camera,this.shadowKey,this.prefs.eco?1:this.quality,this.sun.castShadow);this.web.shadowMap.needsUpdate=shadowRefresh;this.web.info.autoReset=false;this.web.info.reset();if(this.cockpitActive){this.web.setRenderTarget(null);this.web.render(this.scene,this.cabinView);}else if(this.composer){try{this.composer.render();}catch(e){console.warn('Three post-processing disabled:',e);this.disposePost();this.postFailed=true;this.web.setRenderTarget(null);this.web.render(this.scene,this.view);}}else this.web.render(this.scene,this.view);for(const [o,v] of hiddenSurface)o.visible=v;Object.assign(this.metrics,{windowTriangles:entries.reduce((sum,e)=>sum+(e.building.geometry.groups.find(g=>g.materialIndex===7)?.count||0)/3,0),actors,avatarTemplates:avatarTemplateCount(),glbActors:[...this.characters.actors.values()].filter(a=>a.rig.root.visible&&a.rig.source==='GLB').length,shadowRefresh,drawCalls:this.web.info.render.calls,triangles:this.web.info.render.triangles,resolution:this.resolution.scale,shadow:this.sun.castShadow?this.shadowSize:0,post:!!this.composer,geometries:this.web.info.memory.geometries,textures:this.web.info.memory.textures});}
 vehicleVisible(b){if(!this.vehicleFrustum)return true;this.vehicleSphere.center.set(b.x,b.y,b.z);this.vehicleSphere.radius=b.radius;return this.vehicleFrustum.intersectsSphere(this.vehicleSphere);}
 sampleVehicleFrame(now,work,target){if(this.vehicleLastFrame!=null&&this.prefs.adaptive!==false)this.vehicleGovernor.sample(now-this.vehicleLastFrame,work,target);this.vehicleLastFrame=now;}
 sampleFrame(now,active){if(!active){this.lastStamp=null;this.vehicleLastFrame=null;return;}if(this.lastStamp!==null)this.resolution.sample(now-this.lastStamp,this.cfg,this.prefs.adaptive);this.lastStamp=now;}
 // Exact skinned outline vertices for the overlay, only called while the player is occluded.
 playerOutlineMesh(){const rig=this.characters?.actors.get('player')?.rig;if(!rig?.root.visible)return null;const mesh=rig.mesh,g=mesh.geometry,attr=g.getAttribute('position'),idx=g.index;rig.root.updateMatrixWorld(true);mesh.skeleton.update();const point=new T.Vector3(),vertices=[];for(let i=0;i<attr.count;i++){mesh.getVertexPosition(i,point);point.applyMatrix4(mesh.matrixWorld);vertices.push([point.x,point.y,point.z]);}const out=[];for(let i=0;i<(idx?.count??attr.count);i++){const p=vertices[idx?idx.getX(i):i];out.push(...p,1,1,1);}return out;}
 dispose(){if(this.disposed)return;this.disposed=true;this.emergency.dispose();this.vehicles.dispose();this.riverSurface.dispose();this.ocean.dispose();this.maritime.dispose();this.economyScene.dispose();this.aviation.dispose();this.metro.dispose();this.underground.dispose();this.characters.dispose();this.atmosphere.dispose();this.assets.clear();this.clearChunks();this.dynamic.geometry.dispose();this.dynamicMaterial.dispose();if(this.bench?.isMesh)this.bench.geometry.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t?.dispose();this.sun.shadow.dispose();this.disposePost();this.web.dispose();}
}

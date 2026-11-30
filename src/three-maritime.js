import * as T from 'three';
import {PORTS,portList,vesselSpecs,distance,mix,headingMix} from './maritime-chart.js';
import {vesselPosition,YARD,TRUCK_BAY} from './maritime.js';
import {tide} from './coastal-water.js';
import {terrainHeight,groundHeight} from './regional-world.js';

function seaY(x,z,minute,time,weather){
 const wind=weather?.wind??.2,dir=.43+Math.sin(minute/1440)*.42+wind;
 return tide(minute)+(.10*Math.sin((x*Math.cos(dir)+z*Math.sin(dir))*.61+time*2.1)+
  .038*Math.sin((x*.38-z*.64)*1.9+time*3.4)+.019*Math.sin(x*2.6+z*1.7-time*4.1))*(.66+wind*1.1+(weather?.storm??0)*1.8);
}
const paints=[0xbc5d3f,0x4c6992,0xd0ab62,0x3c7b65];
const steel=0x344752,deck=0x9a9e90,white=0xece7d6,glass=0x203f53,red=0xae3d31,blue=0x235169;
export function setDeliveryLights(model,t,job,night){for(const lamp of model.userData.lamps||[])lamp.visible=!!night&&!!t.economyJobId&&!!job&&!['loading','unloading'].includes(job.phase);}
export class MaritimeScene {
 constructor(scene){
  this.scene=scene;this.geometry=new Map();this.materials=new Map();this.models=new Map();this.ports=new Map();
  this.root=new T.Group();scene.add(this.root);this.actors=new Map();this.crates=new Map();this.crane=null;this.truck=null;this.freightTrucks=new Map();
 }
 material(color,kind='paint'){
  const key=color+':'+kind;
  if(!this.materials.has(key))this.materials.set(key,new T.MeshStandardMaterial({color,
   roughness:kind==='glass'?.16:kind==='steel'?.32:.74,metalness:kind==='steel'?.56:.07,
   ...(kind==='light'?{emissive:color,emissiveIntensity:.85}:{})}));
  return this.materials.get(key);
 }
 geo(key,make){if(!this.geometry.has(key))this.geometry.set(key,make());return this.geometry.get(key);}
 box(g,x,y,z,w,h,l,c,kind){
  const m=new T.Mesh(this.geo('box',()=>new T.BoxGeometry()),this.material(c,kind));
  m.position.set(x,y,z);m.scale.set(w,h,l);g.add(m);return m;
 }
 beam(g,a,b,width,c){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));
  const m=this.box(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,v.length(),width,c,'steel');
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
 }
 hull(kind,lod){
  return this.geo(kind+':hull:'+lod,()=>{
   const {length,width}=vesselSpecs[kind],high=kind==='cargo'?1.5:kind==='ferry'?.95:.58;
   const keel=kind==='cargo'?-1.16:kind==='ferry'?-.59:-.38;
   const stations=lod===2?[[-.5,.65],[-.3,1],[.28,1],[.5,.04]]:[[-.5,.67],[-.44,.9],[-.30,1],[-.09,1],[.19,.99],[.34,.73],[.44,.35],[.5,.018]];
   const contour=lod===0?[[-1,1],[-.89,.30],[-.70,.06],[-.42,-.52],[0,-.8],[.42,-.52],[.70,.06],[.89,.30],[1,1]]:
    [[-1,1],[-.68,.01],[-.42,-.68],[.42,-.68],[.68,.01],[1,1]];
   const n=contour.length+1,p=[],indices=[];
   for(const [z,k] of stations){
    for(const [x,y] of [...contour,contour[0]])p.push(x*width*k/2,y<0?-y*keel:y*high+(z>.28?(z-.28)*high*.54:0),z*length);
   }
   for(let i=0;i<stations.length-1;i++)for(let j=0;j<n-1;j++){
    const a=i*n+j,b=a+n;indices.push(a,a+1,b,a+1,b+1,b);
   }
   for(let j=1;j<n-2;j++)indices.push(0,j+1,j,(stations.length-1)*n,(stations.length-1)*n+j,(stations.length-1)*n+j+1);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();return g;
  });
 }
 windows(g,y,z,w,side=0){
  for(let i=-1;i<=1;i++)this.box(g,i*w/3,y,z,w*.25,.35,.1,glass,'glass');
  if(side)for(const x of [-w/2,w/2])for(let t=-1;t<=1;t++)this.box(g,x,y,z-side/2+t*.46,.075,.32,.33,glass,'glass');
 }
 ship(kind,lod){
  const g=new T.Group(),spec=vesselSpecs[kind],w=spec.width,l=spec.length;
  const hull=new T.Mesh(this.hull(kind,lod),this.material(spec.color));hull.material.side=T.DoubleSide;g.add(hull);
  const b=(x,y,z,a,h,d,c,k)=>this.box(g,x,y,z,a,h,d,c,k);
  if(kind==='cargo'){
   b(0,1.44,-.4,w*.81,.18,l*.69,deck);
   b(0,2.53,-9.7,5.2,2.12,4.2,white);
   b(0,3.82,-9.1,5.9,.55,3.0,white);this.windows(g,3.84,-7.57,5.2,2.3);
   b(0,3.47,-12,1.4,2.72,1.24,steel,'steel');b(0,4.80,-12,1.43,.23,1.29,red);
   if(lod<2)for(const x of [-2.7,2.7])b(x,1.71,1.0,.13,.3,17.5,steel,'steel');
   if(lod===0){b(0,2.05,11,.16,1.65,.16,steel,'steel');b(0,2.89,11,1.2,.12,.1,white);}
  }else if(kind==='ferry'){
   b(0,.91,-.2,w*.83,.17,l*.72,deck);b(0,1.66,-.45,3.35,1.16,6.6,white);
   b(0,2.38,.66,3.7,.26,5.4,blue);this.windows(g,1.79,2.86,3.15,5);
   for(const x of [-1.69,1.69])for(let z=-3;z<=2;z+=.72)b(x,1.88,z,.08,.39,.50,glass,'glass');
   b(0,2.59,2,1.6,.55,1.5,white);b(0,2.71,2.78,1.3,.25,.07,glass,'glass');
   b(0,1.12,-4.6,2.31,.27,.8,blue);
  }else if(kind==='fish'){
   b(0,.61,0,w*.73,.17,l*.71,0x9b7754);b(0,1.19,1.21,2.21,1.2,1.65,white);this.windows(g,1.43,2.07,1.93,1.2);
   b(0,1.91,1.12,2.47,.22,1.97,0x246766);b(.22,.83,-1.21,1.17,.36,.96,0x76865b);
   if(lod<2){this.beam(g,[-1,.63,-2.4],[0,2.89,-1.72],.14,steel);this.beam(g,[1,.63,-2.4],[0,2.89,-1.72],.14,steel);this.beam(g,[0,2.89,-1.72],[0,1.92,-3.1],.1,steel);}
  }else{
   b(0,.56,-.15,w*.72,.13,l*.65,0x414b55);b(0,.76,.34,w*.69,.65,1.3,kind==='rescue'?0xf8e5c4:white);
   b(0,1.09,.91,w*.65,.41,.07,glass,'glass');b(0,.83,-1.1,w*.70,.22,.43,kind==='rescue'?0x343d43:0xc59f7d);
   b(0,.32,-l*.49,w*.37,.57,.48,steel,'steel');
   if(kind==='rescue'){b(0,1.38,.15,w*.73,.16,1.10,0xef933f);b(0,1.56,.15,.63,.13,.23,0xffe480,'light');}
   else{b(-w*.30,.63,.45,.12,.31,l*.54,white);b(w*.30,.63,.45,.12,.31,l*.54,white);}
  }
  if(lod<2){
   for(const dir of [-1,1]){
    const x=dir*w*.44,y=kind==='cargo'?1.82:kind==='ferry'?1.25:.83;
    b(x,y,-l*.24,.14,.13,l*.44,steel,'steel');
    b(x,y+.19,0,.14,.13,.19,dir<0?0xfa4337:0x74ff9e,'light');
   }
  }
  return g;
 }
 makePort(port){
  const g=new T.Group(),{shore:s,water:w}=port;
  const pierW=port.kind==='cargo'?34:2.55,deckHeight=port.kind==='cargo'?2.12:Math.max(.77,terrainHeight(s.x,s.z)+.11);
  const from=port.kind==='cargo'?s.x:w.x<s.x?w.x+2.3:s.x;
  const to=port.kind==='cargo'?w.x-5:w.x<s.x?s.x:w.x-2.5;
  const box=(x,y,z,a,b,c,color,kind)=>this.box(g,x,y,z,a,b,c,color,kind);
  box((from+to)/2,deckHeight-.22,s.z,to-from,.44,pierW,0x959b92);
  for(let i=from+2;i<to;i+=5){
   box(i,(deckHeight-2)/2,s.z+pierW*.34,.43,deckHeight+2,.43,steel);
   if(pierW>5)box(i,(deckHeight-2)/2,s.z-pierW*.34,.43,deckHeight+2,.43,steel);
  }
  const lamp=(x,z,y)=>{
   box(x,y+1.10,z,.095,2.2,.095,steel,'steel');
   box(x,y+2.22,z,.32,.15,.24,0xffd494,'light');
   const light=new T.PointLight(0xffdbab,0,15,1.5);
   light.position.set(x,y+2.15,z);g.add(light);(g.userData.lamps??=[]).push(light);
  };
  if(port.kind!=='cargo'){
   for(const z of [s.z-pierW/2,s.z+pierW/2])box((from+to)/2,deckHeight+.7,z,to-from,.09,.09,0x406376,'steel');
   const x=s.x+(port===PORTS.island?4:-4),h=Math.max(.4,terrainHeight(x,s.z+4));
   box(x,h+1.16,s.z+4,4.4,2.25,4.2,0xe0cfac);box(x,h+2.36,s.z+4,4.8,.22,4.6,0x2d6a73);
   box(x,h+1.48,s.z+1.88,2.9,.75,.055,glass,'glass');
   lamp(to-1,s.z+1.18,deckHeight);
   lamp(from+1,s.z-1.18,deckHeight);
   for(let x=from+1;x<to;x+=5){
    for(const z of [s.z-1.2,s.z+1.2])box(x,deckHeight+.35,z,.08,.71,.08,steel,'steel');
   }
  }else{
   box(560,terrainHeight(560,-211)+1.9,-211,18,3.8,9,white);
   box(560,terrainHeight(560,-211)+3.85,-211,18.4,.3,9.55,blue);
   box(560,terrainHeight(560,-211)+1.85,-206.46,13,.84,.09,glass,'glass');
   for(const z of [-204,-179])lamp(590,z,deckHeight);
   for(const x of [558,572,586,600]){
    box(x,deckHeight+.023,-183.9,3.1,.034,.13,0xe9cb78);
    box(x,deckHeight+.023,-189.8,3.1,.034,.13,0xe9cb78);
   }
   for(const z of [-201,-196,-191,-186,-181]){
    box(to-.23,deckHeight+.10,z,.38,.26,.68,0x911f26);
    box(to+.02,deckHeight-.42,z,.30,1.13,.67,steel);
   }
   const lighthouse=this.geo('tower',()=>new T.CylinderGeometry(.55,.71,1,16));
   for(let i=0;i<5;i++){
    const band=new T.Mesh(lighthouse,this.material(i%2?0xaa563e:0xf0e2be));
    band.position.set(584,deckHeight+.48+i*.88,-205.5);band.scale.y=.89;g.add(band);
   }
   box(584,deckHeight+4.65,-205.5,1.02,.44,1.02,0xffe4b7,'light');
   for(const [i,p] of YARD.entries()){
    box(p.x,deckHeight+.02,p.z,3.85,.05,3.55,i%2?0xbcbcae:0x939a8b);
   }
   const y=10.9;
   for(const x of [575,614]){
    for(const z of [-202,-172]){
     box(x,6.3,z,.66,8.8,.66,0xcb7632,'steel');
     this.beam(g,[x-1.8,2.25,z],[x,8,z],.19,0xc78740);
    }
    box(x,y+.36,-187,35*.024,.54,35,0x566671,'steel');
   }
   const bridge=box(594.5,y,-192.5,40,1.06,1.35,0xdd9043,'steel');
   this.crane={bridge,trolley:box(598,y-.51,-192.5,1.2,.74,1.1,0x385568),cable:box(598,7,-192.5,.065,5,.065,steel,'steel'),
    spreader:box(598,4.4,-192.5,1.62,.17,3.1,0xc38d47)};
  }
  return g;
 }
 crate(c){
  if(this.crates.has(c.id))return this.crates.get(c.id);
  const g=new T.Group(),length=c.type==='40 ft'?5.8:3.05;
  this.box(g,0,.50,0,2.0,.98,length,paints[c.id%paints.length],'steel');
  const count=Math.floor((length-.31)/.19);
  const ribs=new T.InstancedMesh(this.geo('box',()=>new T.BoxGeometry()),this.material(paints[c.id%paints.length]),count*2);
  const matrix=new T.Matrix4();
  for(let i=0;i<count;i++)for(const side of [-1,1]){
   matrix.makeScale(.042,.83,.045);matrix.setPosition(side,.5,-length/2+.17+i*.19);
   ribs.setMatrixAt(i*2+Number(side>0),matrix);
  }
  ribs.instanceMatrix.needsUpdate=true;g.add(ribs);
  for(const x of [-.68,.68])this.box(g,x,.5,-length/2,.026,.85,.065,steel);
  this.root.add(g);this.crates.set(c.id,g);return g;
 }
 makeDeliveryVan(){
  const g=new T.Group(),lamps=[],b=(x,y,z,w,h,l,c,k)=>this.box(g,x,y,z,w,h,l,c,k);
  // Fictional compact last-mile truck:4.0 x1.45 world units, shared procedural PBR parts.
  b(0,.36,0,1.32,.24,3.9,steel);b(0,.91,.98,1.39,1.04,1.62,0x347d9c);
  b(0,.62,1.78,1.37,.38,.35,0x347d9c);b(0,1.19,1.72,1.19,.40,.04,glass,'glass');
  for(const sign of [-1,1]){b(sign*.70,1.14,1.03,.025,.43,1.02,glass,'glass');b(sign*.78,.98,1.55,.15,.20,.12,steel);b(sign*.70,.79,.92,.025,.025,.18,0xd5dce0);b(sign*.48,.57,1.965,.25,.15,.035,0x687079);b(sign*.53,.52,-1.945,.22,.15,.035,0x6e3030);lamps.push(b(sign*.48,.57,1.99,.23,.13,.025,0xfff2c6,'light'),b(sign*.53,.52,-1.97,.20,.13,.025,0xcc4439,'light'));}
  b(0,.61,-.74,1.40,.16,2.32,0xa4b1b5);for(const x of [-.68,.68])b(x,.84,-.74,.055,.40,2.32,0x347d9c);b(0,.84,-1.90,1.40,.40,.055,0x347d9c);
  for(const x of[-.64,.64])for(const z of[-1.26,1.25]){const wheel=new T.Mesh(this.geo('wheel',()=>new T.CylinderGeometry(1,1,1,12)),this.material(0x212429));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.30,z);wheel.scale.set(.30,.16,.30);g.add(wheel);}
  g.userData.lamps=lamps;for(const lamp of lamps)lamp.visible=false;return g;
 }
 makeTruck(){
  const g=new T.Group(),b=(x,y,z,w,h,l,c,k)=>this.box(g,x,y,z,w,h,l,c,k);
  b(0,.62,0,2.35,.48,9.3,steel);b(0,1.53,3.15,2.4,1.65,2.05,0x32667e);
  b(0,1.83,4.19,1.99,.70,.064,glass,'glass');b(0,1.08,-1.42,2.38,.26,6.0,0x656d75);
  for(const x of [-1.15,1.15])for(const z of [-3.51,-2.60,1.70,3.61]){
   const wheel=new T.Mesh(this.geo('wheel',()=>new T.CylinderGeometry(1,1,1,12)),this.material(0x212429));
   wheel.rotation.z=Math.PI/2;wheel.position.set(x,.41,z);wheel.scale.set(.43,.31,.43);g.add(wheel);
  }
  return g;
 }
 wake(id){
  const s=this.actors.get(id);
  if(s.wake)return s.wake;
  const geometry=new T.BufferGeometry(),material=new T.MeshBasicMaterial({color:0xd1f6ec,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false});
  const a=new T.Float32BufferAttribute(new Float32Array(16*6*3),3);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',a);
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=6;geometry.setDrawRange(0,0);this.root.add(mesh);
  return s.wake={mesh,geometry,material,a,last:-Infinity,points:[]};
 }
 moveWake(b,pos,t,minute,weather,mobile){
  const k=this.wake(b.id),spec=vesselSpecs[b.kind];
  if(b.speed>1&&t-k.last>.13){
   const half=spec.length*.48;
   k.points.push({x:pos.x-Math.sin(b.yaw)*half,z:pos.z-Math.cos(b.yaw)*half,yaw:b.yaw,t});k.last=t;
  }
  const limit=mobile?8:16;while(k.points.length&&(k.points.length>limit||t-k.points[0].t>4.1))k.points.shift();
  let i=0;
  const side=(p,sign)=>{
   const age=t-p.t,w=spec.width*(.17+age*.23);
   const x=p.x+Math.cos(p.yaw)*w*sign,z=p.z-Math.sin(p.yaw)*w*sign;
   return [x,seaY(x,z,minute,t,weather)+.045,z];
  };
  for(let n=1;n<k.points.length;n++){
   const a=k.points[n-1],b=k.points[n];
   for(const v of [side(a,-1),side(a,1),side(b,1),side(a,-1),side(b,1),side(b,-1)])k.a.setXYZ(i++,...v);
  }
  k.a.needsUpdate=true;k.geometry.setDrawRange(0,i);k.mesh.visible=i>0;k.material.opacity=Math.min(.44,.19+k.points.length*.014);
  return Number(i>0);
 }
 update(state,renderer,time){
  const m=state.maritime;this.root.visible=!!m;
  if(!m)return {ships:0,wakes:0,portMeshes:0};
  const f=renderer.maritimeFraction??1,minute=state.minutes+f,weather=renderer.weather,mobile=!!renderer.mobileBudget;
  const limit=62+Math.hypot(renderer.width,renderer.height)/Math.max(1,renderer.unit)*.65;
  const visible=p=>distance(p,renderer.camera)<=limit;
  for(const p of portList){
   if(visible(p.water)&&!this.ports.has(p.id)){
    const g=this.makePort(p);this.ports.set(p.id,g);this.root.add(g);
   }
   const port=this.ports.get(p.id);
   if(port){
    port.visible=visible(p.water);
    const h=minute%1440,night=h>=1080||h<360;
    for(const l of port.userData.lamps||[])l.intensity=night&&port.visible?(mobile?12:20):0;
   }
  }
  let ships=0,wakes=0;
  for(const b of Object.values(m.ships)){
   if(!this.actors.has(b.id))this.actors.set(b.id,{models:new Map(),pos:null});
   const a=this.actors.get(b.id),pos=vesselPosition(b,f);
   for(const g of a.models.values())g.visible=false;
   if(!visible(pos)||b.phase==='offmap'){
    if(a.wake){a.wake.mesh.visible=false;a.wake.points.length=0;}
    a.pos=null;continue;
   }
   const d=distance(pos,renderer.camera),lod=d>120||renderer.camera.zoom<.66?2:d>62||mobile?1:0;
   if(!a.models.has(lod)){const g=this.ship(b.kind,lod);a.models.set(lod,g);this.root.add(g);}
   const g=a.models.get(lod);
   const wave=seaY(pos.x,pos.z,minute,time,weather);
   g.position.set(pos.x,wave,pos.z);g.rotation.set(Math.sin(time*1.85+b.id.length)*.008,b.yaw,Math.cos(time*1.38)*.014);
   g.visible=true;ships++;a.pos={...pos,y:wave,yaw:b.yaw};
   if(lod<2)wakes+=this.moveWake(b,pos,time,minute,weather,mobile);else if(a.wake)a.wake.mesh.visible=false;
  }
  for(const t of m.freightVehicles||[]){const p=mix(t.last,t.pos,f);let model=this.freightTrucks.get(t.id);if(!visible(p)){if(model)model.visible=false;continue;}if(!model){model=this.makeDeliveryVan();this.root.add(model);this.freightTrucks.set(t.id,model);const load=new T.Group();this.box(load,0,.77,-.74,1.14,.12,1.65,0x9d794d);for(const x of[-.36,.36])this.box(load,x,1.02,-.74,.51,.45,1.45,0xb28d60);model.add(load);model.userData.cargo=load;}model.visible=true;model.position.set(p.x,Math.max(groundHeight(p.x,p.z),p.x>=550&&Math.abs(p.z+192)<36?2.12:-100),p.z);model.rotation.y=headingMix(t.lastYaw??t.yaw,t.yaw,f);model.userData.cargo.visible=!!t.economyLoad?.length;const job=state.realEconomy?.carrierJobs?.[t.id],night=(renderer.weather?.night??(minute%1440<360||minute%1440>=1080?1:0))>.08;setDeliveryLights(model,t,job,night);}
  const live=new Set(m.containers.map(c=>c.id));
  for(const [id,g] of this.crates)if(!live.has(id)){this.root.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.crates.delete(id);}else g.visible=false;
  const cargo=this.actors.get(m.ships.cargo.id)?.pos;
  const truck=mix(m.truck.last,m.truck.pos,f);
  if(visible(truck)){
   if(!this.truck){this.truck=this.makeTruck();this.root.add(this.truck);}
   this.truck.visible=true;this.truck.position.set(truck.x,Math.max(groundHeight(truck.x,truck.z),truck.x>=550&&Math.abs(truck.z+192)<18?2.12:-100),truck.z);
   this.truck.rotation.y=headingMix(m.truck.lastYaw??m.truck.yaw,m.truck.yaw,f);
   if(!this.truck.userData.economyCargo){const g=new T.Group();this.box(g,0,.88,-1.25,1.35,.12,1.65,0x9d794d);for(const x of [-.36,.36])this.box(g,x,1.25,-1.25,.65,.65,1.45,0xb28d60);this.truck.add(g);this.truck.userData.economyCargo=g;}
   this.truck.userData.economyCargo.visible=!!m.truck.economyLoad?.length;
  }else if(this.truck)this.truck.visible=false;
  const yard=visible(PORTS.cargo.water);
  const deckSlot=i=>({x:(cargo?.x??PORTS.cargo.water.x)+(i%2?1.22:-1.22),y:(cargo?.y??0)+1.57,
   z:(cargo?.z??PORTS.cargo.water.z)+4-Math.floor(i/2)*5});
  const yardSlot=i=>({...YARD[i],y:2.15});
  for(const c of m.containers){
   let p=null,yaw=0;
   if(c.where==='yard'&&yard)p=yardSlot(c.slot);
   if(c.where==='ship'&&cargo){
    const i=c.slot,offX=i%2?1.22:-1.22,offZ=4-Math.floor(i/2)*5;
    p={x:cargo.x+Math.cos(cargo.yaw)*offX+Math.sin(cargo.yaw)*offZ,y:cargo.y+1.57,
     z:cargo.z+Math.cos(cargo.yaw)*offZ-Math.sin(cargo.yaw)*offX};
    yaw=cargo.yaw;
   }
   if(c.where==='truck'&&this.truck?.visible){p={x:truck.x-Math.sin(m.truck.yaw)*1.4,y:this.truck.position.y+1.21,z:truck.z-Math.cos(m.truck.yaw)*1.4};yaw=m.truck.yaw;}
   if(c.where==='crane'&&yard&&m.crane){
    const j=m.crane,u=Math.max(0,Math.min(1,(minute-j.start)/(j.end-j.start)));
    const source=j.from==='ship'?deckSlot(j.fromSlot):yardSlot(j.fromSlot),target=j.dest==='ship'?deckSlot(j.slot):yardSlot(j.slot);
    const h=7.25,travel=Math.max(0,Math.min(1,(u-.25)/.52));
    p={...mix(source,target,travel),y:u<.25?source.y+(h-source.y)*u/.25:u>.77?h+(target.y-h)*(u-.77)/.23:h};
    if(this.crane){
     const {bridge,trolley,cable,spreader}=this.crane;bridge.position.z=p.z;
     trolley.position.x=p.x;trolley.position.z=p.z;cable.position.set(p.x,(10.5+p.y+1)/2,p.z);
     cable.scale.y=Math.max(.19,10.5-p.y-1);spreader.position.set(p.x,p.y+1.09,p.z);
    }
   }
   if(yard&&m.truck.transfer?.id===c.id){
    const j=m.truck.transfer,u=Math.max(0,Math.min(1,(minute-j.start)/(j.end-j.start)));
    const a=yardSlot(j.slot),b={...TRUCK_BAY,y:3.33};
    const t=j.outbound?u:1-u;
    p={...mix(a,b,t),y:a.y+(b.y-a.y)*t+Math.sin(Math.PI*t)*.75};
   }
   if(p){const g=this.crate(c);g.visible=true;g.position.set(p.x,p.y,p.z);g.rotation.y=yaw;}
  }
  return {ships,wakes,portMeshes:[...this.ports.values()].filter(p=>p.visible).length};
 }
 dispose(){
  this.scene.remove(this.root);
  for(const a of this.actors.values())if(a.wake){a.wake.geometry.dispose();a.wake.material.dispose();}
  for(const g of this.geometry.values())g.dispose();
  for(const m of this.materials.values())m.dispose();
  this.root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.root.clear();this.actors.clear();this.ports.clear();this.crates.clear();this.freightTrucks.clear();this.geometry.clear();this.materials.clear();
 }
}

import * as T from 'three';
import * as defaultLayout from './metro-layout.js';
import * as defaultEngine from './metro.js';


export function createMetroScene(layout=defaultLayout,engine=defaultEngine){
const {METRO,RAIL,STATIONS,DEPOT,PIERS,railPose,stationWalk}=layout;
const {trainPose,metroPassengerPose}=engine;
const C={body:0xe3e9e7,blue:METRO.id==='M2'?0xe38a32:0x197fcb,dark:0x1d303c,glass:0x2c596e,steel:0x647887,
 concrete:0xb5c0bb,deck:0xbec9c4,yellow:0xf1d379,red:0xef4846,light:0xf4f4d0};
function mergeGroup(group,geometries,key){
 group.updateMatrixWorld(true);
 const bins=new Map();
 group.traverse(m=>{
  if(!m.isMesh)return;
  if(!bins.has(m.material))bins.set(m.material,[]);
  let g=m.geometry.clone().applyMatrix4(m.matrixWorld);
  if(g.index){const original=g;g=original.toNonIndexed();original.dispose();}
  bins.get(m.material).push(g);
 });
 group.clear();
 let i=0;
 for(const [material,rows] of bins){
  const geometry=new T.BufferGeometry();
  for(const name of ['position','normal','uv']){
   const length=rows.reduce((n,g)=>n+(g.attributes[name]?.array.length??g.attributes.position.count*2),0),values=new Float32Array(length);
   let offset=0;for(const g of rows){const a=g.attributes[name]?.array??new Float32Array(g.attributes.position.count*2);values.set(a,offset);offset+=a.length;}
   geometry.setAttribute(name,new T.BufferAttribute(values,3));
  }
  for(const g of rows)g.dispose();
  geometry.computeBoundingSphere();
  geometries.set(key+':'+i++,geometry);
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
 }
 return group;
}
function roofMesh(width,length,segments){
 const p=[],f=[];
 for(let i=0;i<=segments;i++){
  const a=i/segments*Math.PI,x=-Math.cos(a)*width/2,y=Math.sin(a)*1.3;
  p.push(x,y,-length/2,x,y,length/2,x,y-.13,-length/2,x,y-.13,length/2);
 }
 for(let i=0;i<segments;i++){
  const a=i*4,b=a+4;
  f.push(a,b,a+1,a+1,b,b+1,a+2,a+3,b+2,a+3,b+3,b+2);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals();return g;
}
class MetroScene{
 constructor(scene){
  this.root=new T.Group();scene.add(this.root);this.scene=scene;
  this.geometry=new Map();this.materials=new Map();this.cache=new Map();this.models=new Map();this.trains=new Map();this.signs=[];
 }
 geo(key,fn){if(!this.geometry.has(key))this.geometry.set(key,fn());return this.geometry.get(key);}
 mat(color,kind='paint'){
  const key=color+':'+kind;
  if(!this.materials.has(key))this.materials.set(key,new T.MeshStandardMaterial({color,
   roughness:kind==='glass'?.15:kind==='metal'?.4:.72,metalness:kind==='metal'?.48:.12,
   emissive:kind==='light'?color:0,emissiveIntensity:.6,side:T.DoubleSide}));
  return this.materials.get(key);
 }
 mesh(g,key,make,color,x,y,z,w=1,h=1,d=1,kind){
  const m=new T.Mesh(this.geo(key,make),this.mat(color,kind));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
 }
 box(g,c,x,y,z,w,h,d,kind){return this.mesh(g,'box',()=>new T.BoxGeometry(),c,x,y,z,w,h,d,kind);}
 beam(g,c,a,b,width,depth=width){
  const v=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);
  const m=this.box(g,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,v.length(),depth);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 }
 sign(g,text,x,y,z,scale=1){
  if(!globalThis.document)return;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#1476b7';ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';
  ctx.font='600 33px system-ui';ctx.textAlign='center';ctx.fillText(text,256,57,490);
  const texture=new T.CanvasTexture(canvas),material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
  const m=new T.Mesh(this.geo('sign',()=>new T.PlaneGeometry(5.5,1.03)),material);m.position.set(x,y,z);m.scale.setScalar(scale);g.add(m);
  this.signs.push({texture,material,parent:g});
 }
 makeTrack(index){
  const group=new T.Group(),start=index*32,end=Math.min(start+32,RAIL.length);
  for(let s=start;s<end;s+=2){
   const a=railPose(s),b=railPose(Math.min(s+2,end));
   this.beam(group,C.concrete,{...a,y:a.y-.55},{...b,y:b.y-.55},2.6,.6);
   if(METRO.id==='M2'&&!STATIONS.some(s=>Math.abs(s.x-a.x)<11&&Math.abs(s.z-a.z)<6))for(const side of [-1,1]){
    const edge=p=>({x:p.x+Math.cos(p.yaw)*side*1.3,y:p.y+1.15,z:p.z-Math.sin(p.yaw)*side*1.3});
    this.beam(group,C.concrete,edge(a),edge(b),.17,2.5);
    this.box(group,C.light,a.x,a.y+1.8,a.z,.1,.08,.4,'light');
   }
   for(const side of [-1,1]){
    const normal=p=>({x:p.x+Math.cos(p.yaw)*side*.47,y:p.y+.06,z:p.z-Math.sin(p.yaw)*side*.47});
    this.beam(group,C.steel,normal(a),normal(b),.085);
   }
   this.box(group,0x75837e,a.x,a.y-.03,a.z,1.7,.14,.18).rotation.y=a.yaw;
  }
  const near=railPose(start+16);
  for(const p of PIERS){
   if(Math.hypot(p.center-near.x,p.z-near.z)>17||index*32>RAIL.length/2)continue;
   this.mesh(group,'pier',()=>new T.CylinderGeometry(.45,.65,1,10),C.concrete,p.x,(p.top+p.y)/2,p.z,1,p.top-p.y,1);
   this.beam(group,C.concrete,{x:p.x,y:p.top-.7,z:p.z},{x:p.center,y:p.top-.7,z:p.z},.8,.8);
  }
  return mergeGroup(group,this.geometry,'track-'+index);
 }
 makeStation(s,lod){
  const g=new T.Group(),roof=new T.Group(),inside=new T.Group(),y=s.y+.7;
  this.box(g,C.deck,s.x,y-.22,s.z,6.4,.48,18);
  this.box(g,C.concrete,s.x,y-3.9,s.z,5.8,.35,17);
  for(const side of [-1,1]){
   this.box(g,C.yellow,s.x+side*3.01,y+.045,s.z,.16,.045,16);
   for(const [z,length] of [[-6,3],[-1.75,1.8],[1.75,1.8],[6,3]])this.box(g,C.glass,s.x+side*3.15,y+1.12,s.z+z,.08,1.85,length,'glass');
   for(let z=-7;z<=7;z+=3.5)this.box(g,C.steel,s.x+side*2.95,y+1.5,s.z+z,.11,3,.12,'metal');
   this.box(g,C.blue,s.x+side*3.1,y+2.6,s.z,.2,.28,18);
   this.box(inside,C.light,s.x+side*2,y+2.8,s.z,.12,.05,15,'light');
   for(let z=-5;z<=5;z+=5){
    this.box(inside,C.blue,s.x+side*1.9,y+.47,s.z+z,.65,.14,1.8);
    this.box(inside,C.steel,s.x+side*1.9,y+.24,s.z+z,.15,.5,.18);
   }
  }
  // Two doorways at the stopping markers in each platform screen.
  for(const side of [-1,1])for(const z of [-3.47,0,3.47]){
   this.box(g,C.blue,s.x+side*3.15,y+.38,s.z+z,.11,.76,.85);
  }
  const canopy=this.mesh(roof,'roof-'+s.kind,()=>roofMesh(7.5,s.kind==='airport'?20:18,16),C.body,s.x,y+3.05,s.z,1,1,1,'metal');
  canopy.castShadow=true;
  for(const z of [-7,0,7])this.beam(roof,C.blue,{x:s.x-3.45,y:y+3.1,z:s.z+z},{x:s.x+3.45,y:y+3.1,z:s.z+z},.13);
  if(METRO.id==='M2')for(const group of [g,roof,inside])for(const mesh of group.children){
   const x=mesh.position.x-s.x,z=mesh.position.z-s.z;mesh.position.x=s.x+z;mesh.position.z=s.z-x;mesh.rotateY(Math.PI/2);
  }
  const path=stationWalk(s,1);
  for(let i=1;i<path.length-1;i++){
   const a=path[i-1],b=path[i];
   this.beam(g,C.concrete,{...a,y:a.y-.15},{...b,y:b.y-.15},1.4,.16);
   const length=Math.hypot(a.x-b.x,a.z-b.z);
   const n=Math.max(1,Math.ceil(Math.abs(b.y-a.y)/.23));
   for(let j=0;j<n;j++)this.box(g,0xd3d9d3,a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n-.06,a.z+(b.z-a.z)*j/n,1.3,.12,Math.max(.2,length/n));
   for(const sign of [-1,1])this.beam(g,C.steel,{x:a.x+sign*.63,y:a.y+.9,z:a.z},{x:b.x+sign*.63,y:b.y+.9,z:b.z},.05);
  }
  this.box(g,C.glass,s.x-2,y-1,s.z-5,1.4,4.5,1.5,'glass');
  this.box(g,C.blue,s.entry.x,y/4,s.entry.z,2.2,.5,1.3);
  this.box(inside,C.blue,s.x-1.4,y-3.4,s.z,1.5,.9,1);
  for(let i=0;i<3;i++)this.box(inside,C.steel,s.x-1.5+i*1.25,y-3.3,s.z+3,.22,1,.7);
  if(lod===0)this.sign(g,s.code+' · '+s.name,s.x,y+2.6,s.z-8.15,s.kind==='airport'?1.3:1);
  mergeGroup(g,this.geometry,'station-'+s.id+'-'+lod);
  mergeGroup(roof,this.geometry,'canopy-'+s.id+'-'+lod);
  mergeGroup(inside,this.geometry,'lounge-'+s.id+'-'+lod);
  g.add(roof,inside);g.userData.roof=roof;g.userData.inside=inside;return g;
 }
 makeDepot(){
  const g=new T.Group(),y=DEPOT.y;
  this.box(g,C.concrete,130,y-.4,5,24,.8,25);
  this.box(g,C.blue,130,y+2.3,-5,24,.45,6);
  this.box(g,C.glass,118,y+1.2,3,.15,3,18,'glass');
  for(let i=0;i<4;i++){
   const x=124+i*4;
   for(const side of [-1,1])this.beam(g,C.steel,{x:x+side*.47,y:y+.06,z:-8},{x:x+side*.47,y:y+.06,z:10},.085);
   this.box(g,C.body,x,y+3,2,2.5,.2,16);
   this.beam(g,C.concrete,{x,y,z:10},{x:144,y,z:10},1.8,.5);
  }
  this.beam(g,C.concrete,{x:144,y,z:10},{x:148,y,z:18},2.5,.5);
  this.sign(g,'ALM · DEPOT AN LẠC',130,y+2.5,11,1.5);
  return mergeGroup(g,this.geometry,'depot');
 }
 makeTrain(lod){
  const body=new T.Group(),doors=[new T.Group(),new T.Group()],bogies=[];
  const l=METRO.carLength;
  const shape=new T.Shape();
  shape.moveTo(-.68,0);shape.lineTo(.68,0);shape.quadraticCurveTo(.81,.2,.77,1.27);
  shape.quadraticCurveTo(.68,1.65,0,1.67);shape.quadraticCurveTo(-.68,1.65,-.77,1.27);shape.quadraticCurveTo(-.81,.2,-.68,0);
  const hull=this.mesh(body,'metro-hull-'+lod,()=>new T.ExtrudeGeometry(shape,{depth:l,steps:1,bevelEnabled:true,
   bevelSegments:lod===0?3:1,bevelSize:.05,bevelThickness:.06,curveSegments:lod===0?8:4}),C.body,0,.58,-l/2);
  hull.castShadow=true;
  for(const side of [-1,1]){
   this.box(body,C.blue,side*.85,1.02,0,.055,.32,l-.12);
   if(lod<2){
    this.box(body,C.glass,side*.855,1.62,0,.035,.63,l-.35,'glass');
    for(const z of [-.9,.9]){
     this.box(doors[side===1?0:1],C.body,side*.89,1.39,z,.035,1.38,.52);
     this.box(doors[side===1?0:1],C.glass,side*.915,1.65,z,.02,.6,.4,'glass');
    }
   }
   if(lod===0)for(const z of [-.6,.45]){
    this.box(body,C.blue,side*.46,1.05,z,.4,.15,.8);
    this.box(body,C.steel,side*.34,1.45,z,.04,1.2,.04,'metal');
   }
  }
  this.box(body,C.glass,0,1.65,l/2+.065,1.08,.54,.04,'glass');
  this.box(body,C.dark,0,.54,0,1.22,.24,l*.8);
  this.box(body,C.steel,0,2.3,-.25,.75,.18,1.1,'metal');
  this.box(body,C.dark,0,.62,l/2+.16,.23,.18,.32);
  if(lod<2){
   for(const z of [-1,1]){
    const bogie=new T.Group();bogie.position.set(0,.35,z);
    this.box(bogie,C.dark,0,0,0,1.27,.25,.65);
    const wheels=[];
    for(const side of [-1,1])for(const p of [-.21,.21]){
     const wheel=this.mesh(bogie,'metro-wheel',()=>new T.CylinderGeometry(.22,.22,.11,10),C.steel,side*.65,-.1,p);
     wheel.rotation.z=Math.PI/2;wheels.push(wheel);
    }
    bogie.userData.wheels=wheels;bogies.push(bogie);
   }
  }
  const head=new T.Group(),tail=new T.Group();
  for(const side of [-1,1]){
   this.box(head,C.light,side*.47,1.11,l/2+.07,.22,.15,.06,'light');
   this.box(tail,C.red,side*.47,1.11,-l/2-.07,.16,.12,.06,'light');
  }
  this.box(body,C.light,0,1.9,l/2+.07,.65,.17,.04,'light');
  mergeGroup(body,this.geometry,'train-'+lod);
  doors.forEach((g,i)=>mergeGroup(g,this.geometry,'door-'+lod+'-'+i));
  return {body,doors,bogies,head,tail};
 }
 instantiateTrain(lod){
  if(!this.models.has(lod))this.models.set(lod,this.makeTrain(lod));
  const template=this.models.get(lod),root=new T.Group(),cars=[];
  for(let i=0;i<METRO.cars;i++){
   const car=new T.Group(),body=template.body.clone(),doors=template.doors.map(g=>g.clone()),bogies=template.bogies.map(g=>g.clone());
   car.add(body,...doors,...bogies);
   if(i===0)car.add(template.head.clone());
   if(i===METRO.cars-1)car.add(template.tail.clone());
   root.add(car);cars.push({car,doors,bogies});
  }
  this.root.add(root);return {root,cars,lod};
 }
 release(key){
  const g=this.cache.get(key);if(!g)return;
  this.root.remove(g);
  const owned=[];
  g.traverse(m=>{if(m.isMesh)owned.push(m.geometry);});
  for(const geometry of new Set(owned)){
   geometry.dispose();
   for(const [key,g] of this.geometry)if(g===geometry)this.geometry.delete(key);
  }
  for(let i=this.signs.length-1;i>=0;i--){
   const sign=this.signs[i];
   if(sign.parent!==g)continue;sign.texture.dispose();sign.material.dispose();this.signs.splice(i,1);
  }
  this.cache.delete(key);
 }
 update(state,renderer,time){
  const camera=renderer.camera,m=state.metro;
  const wanted=[];
  const visible=p=>{
   const q=renderer.project(p.x,p.y??10,p.z);
   return q.x>-130&&q.x<renderer.width+130&&q.y>-130&&q.y<renderer.height+130;
  };
  const lod=camera.zoom<.8?2:camera.zoom<1.8?1:0;
  for(let i=0;i<Math.ceil(RAIL.length/32);i++){
   const p=railPose(i*32+16);if(visible(p))wanted.push({key:'rail:'+i,type:'rail',index:i,p});
  }
  for(const s of STATIONS)if(visible(s))wanted.push({key:'station:'+s.id+':'+lod,type:'station',station:s,p:s});
  wanted.sort((a,b)=>Math.hypot(a.p.x-camera.x,a.p.z-camera.z)-Math.hypot(b.p.x-camera.x,b.p.z-camera.z));
  if(visible(DEPOT))wanted.unshift({key:'depot',type:'depot',p:DEPOT});
  const selected=wanted.slice(0,22),keys=new Set(selected.map(p=>p.key));
  for(const g of this.cache.values())g.visible=false;
  const build=selected.find(p=>!this.cache.has(p.key));
  if(build){
   if(this.cache.size>=28){const key=[...this.cache.keys()].find(k=>!keys.has(k));if(key)this.release(key);}
   const g=build.type==='rail'?this.makeTrack(build.index):build.type==='depot'?this.makeDepot():this.makeStation(build.station,lod);
   this.cache.set(build.key,g);this.root.add(g);
  }
  for(const p of selected){
   const g=this.cache.get(p.key);if(!g)continue;
   g.visible=true;this.cache.delete(p.key);this.cache.set(p.key,g);
   if(g.userData.roof){
    const inside=[state.metro?.journey,state.metro?.npc?.journey].find(j=>j&&['entering','waiting','exiting'].includes(j.stage)&&
     (j.stage==='exiting'?j.destination:j.origin)===p.station?.id);
    g.userData.roof.visible=!inside;
    g.userData.inside.visible=lod<2;
   }
  }
  for(const a of this.trains.values())a.root.visible=false;
  let rendered=0;
  for(const t of m?.fleet||[]){
   const p=trainPose(t,m,renderer.airFraction??0);
   if(!visible(p))continue;
   const key=t.id+':'+lod;
   if(!this.trains.has(key))this.trains.set(key,this.instantiateTrain(lod));
   const a=this.trains.get(key);a.root.visible=true;
   for(const [index,c] of a.cars.entries()){
    const q=trainPose(t,m,renderer.airFraction??0,index);
    c.car.position.set(q.x,q.y,q.z);c.car.rotation.set(-q.pitch,q.yaw,0,'YXZ');
    for(const [side,g] of c.doors.entries())g.position.z=side?t.doors*.38:0;
    for(const [i,b] of c.bogies.entries()){
     const front=railPose(t.s-index*(METRO.carLength+METRO.coupler)-(i===0?-1:1));
     b.rotation.y=Math.atan2(Math.sin(front.yaw-q.yaw),Math.cos(front.yaw-q.yaw));
     for(const wheel of b.children)if(wheel.geometry===this.geometry.get('metro-wheel'))wheel.rotation.x=t.distance/.22;
    }
   }
   rendered++;
  }
  for(const mat of this.materials.values())if(mat.emissive?.getHex())mat.emissiveIntensity=(state.minutes%1440>1080||state.minutes%1440<360)?1.5:.45;
  return {metroTrainsRendered:rendered,metroStaticChunks:this.cache.size,metroGeometry:this.geometry.size,
   metroStaticQueue:Math.max(0,selected.filter(p=>!this.cache.has(p.key)).length),metroLOD:lod};
 }
 dispose(){
  this.scene.remove(this.root);
  for(const g of this.geometry.values())g.dispose();
  for(const m of this.materials.values())m.dispose();
  for(const s of this.signs){s.texture.dispose();s.material.dispose();}
  this.root.clear();this.cache.clear();this.models.clear();this.trains.clear();this.geometry.clear();this.materials.clear();this.signs=[];
 }
}

return MetroScene;
}
export const MetroScene=createMetroScene();

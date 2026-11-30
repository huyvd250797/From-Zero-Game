import * as T from 'three';
import {ALX,AIRCRAFT,AIRFIELD,floorRoute,gateWalk} from './airport-layout.js';
import {aircraftPose,passengerPose,cargoVehiclePose} from './aviation.js';

const metal=0xd3e0e5,concrete=0xbec9c7,blue=0x366e7e,asphalt=0x323d45;
function surface(rows,columns,sample){
 const v=[],f=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++)v.push(...sample(i/rows,j/columns));
 for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
  const a=i*(columns+1)+j,b=a+columns+1;f.push(a,b,a+1,a+1,b,b+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();return g;
}
export class AviationScene {
 constructor(scene){
  this.scene=scene;this.root=new T.Group();scene.add(this.root);
  this.geometries=new Map();this.materials=new Map();this.planes=new Map();this.airport=null;
 }
 geo(k,fn){if(!this.geometries.has(k))this.geometries.set(k,fn());return this.geometries.get(k);}
 mat(c,finish='paint'){
  const k=c+':'+finish;
  if(!this.materials.has(k))this.materials.set(k,new T.MeshStandardMaterial({color:c,
   metalness:finish==='metal'?.37:.04,roughness:finish==='glass'?.17:.6,side:T.DoubleSide,
   emissive:finish==='light'?c:0,emissiveIntensity:.52}));
  return this.materials.get(k);
 }
 mesh(g,shape,c,x,y,z,w=1,h=1,d=1,type){
  const m=new T.Mesh(shape,this.mat(c,type));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
 }
 box(g,c,x,y,z,w,h,d,type){return this.mesh(g,this.geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,type);}
 disk(g,c,x,y,z,r,h,type){return this.mesh(g,this.geo('disc',()=>new T.CylinderGeometry(1,1,1,40)),c,x,y,z,r,h,r,type);}
 line(g,c,a,b,w,type){
  const d=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);
  const m=this.box(g,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,d.length(),w,type);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 markings(g,points,color,scale){
  const batch=new T.InstancedMesh(this.geo('box',()=>new T.BoxGeometry()),this.mat(color,'light'),points.length);
  const mat=new T.Matrix4();
  for(const [i,p] of points.entries()){mat.makeScale(...scale);mat.setPosition(...p);batch.setMatrixAt(i,mat);}
  g.add(batch);return batch;
 }
 petal(g,x,z,r,angle,width,base,shade,widthDetail){
  const shape=side=>surface(18,12,(t,u)=>{
   const n=(u*2-1)*width*(.32+.68*Math.sin(Math.PI*t)**.67),l=r*(.13+.87*t);
   const y=base+1.8*Math.sin(Math.PI*t)+t*t*1.75-.48*(Math.abs(u*2-1)**1.7)+side;
   return [l,n,y];
  });
  const group=new T.Group();group.position.set(x,0,z);group.rotation.y=angle;
  for(const [side,color] of [[0,shade],[-.17,0x80949e]]){
   const m=this.mesh(group,this.geo('petal:'+r+':'+width+':'+base+':'+side,()=>shape(side)),color,0,0,0,1,1,1,'metal');
   m.geometry.rotateX(m.geometry.userData.ready?0:-Math.PI/2);m.geometry.userData.ready=true;
   m.scale.z=-1;
  }
  if(widthDetail){
   for(const u of [-1,1]){
    const pts=Array.from({length:13},(_,j)=>{
     const t=j/12;return new T.Vector3(r*(.13+.87*t),base+1.8*Math.sin(Math.PI*t)+t*t*1.75-.48,-u*width*(.32+.68*Math.sin(Math.PI*t)**.67));
    });
    const rail=this.geo('petal-rim:'+r+':'+base+':'+width+':'+u,()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.073,5,false));
    this.mesh(group,rail,0xc2f1ed,0,0,0,1,1,1,'light');
   }
  }
  g.add(group);
 }
 makeAirport(){
  const g=new T.Group(),roof=new T.Group(),floors=new T.Group(),y=AIRFIELD.y;
  const mark=(...args)=>this.box(g,...args);
  mark(0x7c8984,135,y-.28,733,220,.5,50);
  mark(0x719069,141,y-.33,711,76,.65,11);
  mark(asphalt,135,y+.03,750,220,.13,11);
  mark(0x5a6770,113,y+.04,737,170,.11,6);
  mark(0x5e6c73,33,y+.05,744,8,.11,15);
  mark(0x9bacaa,139,y+.05,726,106,.12,14);
  this.markings(g,Array.from({length:25},(_,i)=>[39+i*8,y+.12,750]),0xebf1dc,[3,.02,.17]);
  const lights=[];
  for(let i=0;i<49;i++)for(const z of [744.6,755.4])lights.push([27+i*4.5,y+.12,z]);
  this.markings(g,lights,0x8bdcfa,[.16,.1,.14]);
  for(const x of [31,239])for(let i=0;i<8;i++)mark(0xeeeeeb,x,y+.11,746.2+i*1.05,2.3,.018,.33);
  for(const s of AIRFIELD.stands){
   mark(0xedd380,s.x,y+.13,728,.14,.02,7);
   mark(blue,s.x-2,y+1.67,722,1.15,.65,6.7,'glass');
   mark(metal,s.x-2,y+1.23,722,1.35,.15,6.8,'metal');
   this.line(g,concrete,{x:143,y:y+2.65,z:719},{x:s.x-2,y:y+1.4,z:721},.65);
  }
  this.disk(g,0xe4ddd0,141,y+.09,715,6.65,.12);
  this.facade=this.mesh(g,this.geo('facade',()=>new T.CylinderGeometry(1,1,1,40,1,true)),0x4d8885,141,y+2.2,715,6.7,4.25,6.7,'glass');
  for(const [x,z,w,d] of [[134,715,9,4.4],[148,716,9,4.4],[141,720,5.5,7.4]]){
   mark(blue,x,y+1.7,z,w,3.3,d,'glass');
   mark(0xd9e4df,x,y+.18,z,w,.27,d);
  }
  for(let i=0;i<28;i++){
   const a=i*Math.PI/14;
   mark(0xb9cdd0,141+Math.cos(a)*6.72,y+2.2,715+Math.sin(a)*6.72,.11,4.4,.11,'metal');
  }
  for(const a of [-.05,Math.PI*.68,Math.PI*1.36])this.petal(roof,141,715,12,a,2.8,y+4.4,0xe1e7e8,true);
  for(let i=0;i<9;i++)this.petal(roof,141,715,6.5,Math.PI*2*i/9,1.52,y+5.02,i%2?0xcddbe0:0xe1e8e7,true);
  this.disk(roof,0x559aad,141,y+6.32,715,2.35,.27,'glass');
  for(let i=0;i<9;i++){
   const a=i*2*Math.PI/9;
   this.line(roof,0xc0dad9,{x:141,y:y+6.67,z:715},{x:141+2.29*Math.sin(a),y:y+6.45,z:715+2.29*Math.cos(a)},.10,'metal');
  }
  this.disk(roof,0xd9bb77,141,y+6.67,715,.46,.26,'light');
  for(const x of [131.8,151]){
   mark(0x778985,x,y+.024,708,10,.045,5);
   for(let j=0;j<6;j++)mark(0xced9cd,x-4.2+j*1.6,y+.055,708,.055,.02,2.3);
  }
  this.line(g,concrete,{x:141,y:4.65,z:708},{x:141,y:y-.17,z:710},1.4);
  mark(0x6e8a73,115,y+.03,710,4.7,.12,2.8);
  this.disk(g,0x7ea499,126,y+.09,710,3.3,.16);
  this.disk(g,0x42a4ac,126,y+.17,710,2.96,.11,'glass');
  for(let i=0;i<13;i++){
   const a=i*2.399963,d=.49+1.91*i/13;
   this.disk(g,0x527b58,126+d*Math.cos(a),y+.24,710+d*Math.sin(a),.25,.033);
   if(i%2===0)this.disk(g,0xdf95af,126+d*Math.cos(a),y+.33,710+d*Math.sin(a),.125,.13);
  }
  for(const [x,z,w,d,c] of [[204,719,15,9,0x4c7481],[222,720,14,12,0x627780],[81,723,10,8,0xb76144]]){
   mark(c,x,y+1.6,z,w,3.2,d);mark(metal,x,y+3.32,z,w+.4,.25,d+.4,'metal');
   mark(0x283e48,x,y+1.26,z+d/2+.05,w*.67,2.35,.11);
  }
  this.disk(g,concrete,73,y+3.5,727,1.3,7);
  this.disk(g,blue,73,y+7.5,727,2.38,1.45,'glass');
  this.disk(g,metal,73,y+8.32,727,2.58,.23,'metal');
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#204350';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#f3efe4';ctx.textAlign='center';
   ctx.font='bold 53px sans-serif';ctx.fillText('AN LAC INTERNATIONAL AIRPORT',512,62);
   ctx.font='26px sans-serif';ctx.fillText('SÂN BAY QUỐC TẾ AN LẠC  •  ALX',512,105);
   const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;this.sign=t;
   const material=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});this.signMaterial=material;
   const sign=new T.Mesh(this.geo('sign',()=>new T.PlaneGeometry(12.8,1.6)),material);
   sign.rotation.y=Math.PI;sign.position.set(141,y+2.15,707.98);g.add(sign);
  }
  for(let i=0;i<4;i++){
   const group=new T.Group(),h=y+i*1.4;
   for(const side of [-1,1])this.box(group,0xe8e2d5,141+side*4.9,h-.08,715,4.5,.16,9);
   this.box(group,0xe8e2d5,141,h-.08,719.5,6.1,.16,1.8);
   for(const x of [136,146])for(const z of [712.5,718.9])this.disk(group,0xb6ccc8,x,h+.64,z,.15,1.28,'metal');
   for(let j=0;j<5;j++)this.box(group,i===2?0x516c74:0x73847b,146.5,h+.33,712.8+j*.7,.63,.44,.47);
   group.userData.floor=i+1;floors.add(group);
  }
  this.fountain=this.mesh(floors,this.geo('fountain',()=>surface(14,12,(h,t)=>{
   const a=(t-.5)*Math.PI*.72,r=.32+h*h*1.64;
   return [Math.sin(a)*r,3.45*(1-h),Math.cos(a)*r];
  })),0x7cc7cc,141,y+.14,714.57,1,1,1,'glass');
  this.lounge=new T.PointLight(0xffdaa4,0,18,1.5);
  this.lounge.position.set(141,y+3.8,712);g.add(this.lounge);
  this.disk(floors,0x3c9291,141,y+.04,715,2.3,.11,'glass');
  for(let j=0;j<8;j++)this.disk(floors,0x6d8b59,141+Math.sin(j*.86)*1.72,y+.14,715+Math.cos(j*.86)*1.72,.4,.24);
  for(let i=1;i<floorRoute.length;i++)this.line(floors,0xaec2bc,floorRoute[i-1],floorRoute[i],.56);
  this.cart=new T.Group();
  this.box(this.cart,0xdda847,0,.28,0,.72,.55,1.24);
  this.box(this.cart,0x3f6571,0,.63,.31,.68,.35,.53,'glass');
  for(const x of [-.37,.37])for(const z of [-.38,.4])this.box(this.cart,0x292f33,x,.15,z,.14,.28,.28);
  this.uld=this.box(this.cart,0x9cabb0,0,.53,-.84,.88,.69,.87,'metal');
  g.add(this.cart);
  g.add(roof,floors);this.roof=roof;this.floors=floors;this.root.add(g);return g;
 }
 makeAircraft(i,lod){
  const d=AIRCRAFT[i],g=new T.Group(),l=d.size,w=d.span,prop=i===2;
  const profile=[[0,0],[.035,.13],[.14,.36],[.27,.43],[.64,.44],[.81,.39],[.94,.26],[1,0]]
   .map(([t,r])=>new T.Vector2(r*l*(i===1?.24:i===3?.22:.18),t*l-l/2));
  const body=this.geo('body:'+i+':'+lod,()=>{const g=new T.LatheGeometry(profile,lod===2?8:lod===1?14:22);g.rotateX(Math.PI/2);return g;});
  this.mesh(g,body,0xe4eeea,0,.91,0);
  const wing=(label,shape)=>{
   const geo=this.geo(label+':'+i,()=>{
    const s=new T.Shape();shape.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));
    s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.105,bevelEnabled:false});g.rotateX(Math.PI/2);return g;
   });this.mesh(g,geo,metal,0,.88,0,1,1,1,'metal');
  };
  wing('wing',[[0,-l*.10],[w*.49,l*.21],[w*.5,l*.30],[0,l*.07],[-w*.5,l*.30],[-w*.49,l*.21],[0,-l*.10]]);
  wing('tail',[[0,l*.28],[w*.18,l*.41],[w*.18,l*.47],[0,l*.43],[-w*.18,l*.47],[-w*.18,l*.41]]);
  const fin=this.geo('fin',()=>{const s=new T.Shape();s.moveTo(0,0);s.lineTo(.23,1.65);s.lineTo(1.08,1.73);s.lineTo(1.6,0);return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false});});
  const tail=this.mesh(g,fin,d.color,0,.98,-l*.49);tail.rotation.y=-Math.PI/2;
  const rotors=[];
  for(const side of [-1,1]){
   const x=side*w*.24,z=prop?.14:.35;
   this.box(g,d.color,x,.71,z,.58,.42,1.15);
   const nac=this.mesh(g,this.geo('nacelle',()=>new T.CylinderGeometry(.93,1,1,16)),0xd8e2e3,x,.69,z,.34,1.42,.34,'metal');nac.rotation.x=Math.PI/2;
   const fan=this.disk(g,0x222e36,x,.69,z+.72,.206,.046);fan.rotation.x=Math.PI/2;
   if(prop&&lod<2){const blade=this.box(g,0x303e48,x,.69,z+.8,.11,1.3,.05);rotors.push(blade);}
   if(lod<2)this.box(g,side>0?0x56e69a:0xf35f54,side*w*.476,.91,-l*.265,.16,.107,.19,'light');
  }
  const gear=new T.Group();
  for(const [x,z] of [[0,l*.29],[-.65,-.45],[.65,-.45]]){
   this.box(gear,0x899ca0,x,.42,z,.095,.58,.12,'metal');
   const wheel=this.mesh(gear,this.geo('wheel',()=>new T.CylinderGeometry(1,1,1,12)),0x24292b,x,.17,z,.21,.17,.21);wheel.rotation.z=Math.PI/2;
  }
  g.add(gear);
  if(lod<2){
   const windows=[];
   if(i!==3)for(const side of [-1,1])for(let j=-5;j<6;j++)windows.push([side*l*(i===1?.10:.073),1.03,j*l*.056]);
   if(windows.length)this.markings(g,windows,0x336069,[.03,.13,.19]).material=this.mat(0x306071,'glass');
   else this.box(g,d.color,.89,1.02,1.5,.05,.47,1.05);
   this.box(g,0x294959,0,1.07,l*.437,.60,.22,.17,'glass');
  }
  return {g,gear,rotors};
 }
 update(state,renderer,time){
  const camera=renderer.camera,m=state.aviation,near=Math.hypot(camera.x-141,camera.z-724)<245;
  if(near&&!this.airport)this.airport=this.makeAirport();
  if(this.airport)this.airport.visible=near;
  if(this.lounge){const clock=state.minutes%1440;this.lounge.intensity=near&&(clock>=1090||clock<390)?16:0;
   this.fountain.rotation.y=.04*Math.sin(time*1.7);}
  if(near&&this.cart){const q=cargoVehiclePose(m,renderer.airFraction??0);this.cart.position.set(q.x,q.y,q.z);this.cart.rotation.y=q.yaw;this.uld.visible=(m?.cargo?.where==='truck'&&(!m.cargo.economyLotId)||m?.exportCargo?.where==='cart');}
  const pass=passengerPose(state,renderer.airFraction??0),j=m?.journey;
  const cut=!!pass?.floor&&['terminal','wait','exit'].includes(j?.stage);
  if(this.roof){this.roof.visible=!cut;this.facade.visible=!cut;this.floors.visible=cut;
   for(const f of this.floors.children)if(f.userData.floor)f.visible=!cut||f.userData.floor<=pass.floor;
  }
  for(const group of this.planes.values())group.g.visible=false;
  let count=0;
  for(const p of m?.planes||[]){
   if(['offworld','hold'].includes(p.phase))continue;
   const q=aircraftPose(p,m,renderer.airFraction??0);
   const distance=Math.hypot(q.x-camera.x,q.z-camera.z);
   if(distance>215/Math.max(.4,camera.zoom))continue;
   const lod=distance>95||camera.zoom<.55?2:renderer.mobileBudget?1:0,key=p.i+':'+lod;
   if(!this.planes.has(key)){const a=this.makeAircraft(p.i,lod);this.planes.set(key,a);this.root.add(a.g);}
   const a=this.planes.get(key);a.g.visible=true;a.g.position.set(q.x,q.y,q.z);
   a.g.rotation.set(-q.pitch,q.yaw,0,'YXZ');a.gear.visible=q.y<AIRFIELD.y+9;
   for(const b of a.rotors)b.rotation.z=time*13;
   count++;
  }
  return {aircraftRendered:count,airportGeometry:this.geometries.size};
 }
 dispose(){
  this.scene.remove(this.root);
  this.root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
  for(const g of this.geometries.values())g.dispose();
  for(const m of this.materials.values())m.dispose();
  this.sign?.dispose();this.signMaterial?.dispose();this.root.clear();this.geometries.clear();this.materials.clear();this.planes.clear();
 }
}

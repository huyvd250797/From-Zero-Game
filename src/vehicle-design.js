import {roundedShell,panel,tube} from './fleet-shapes.js';
import {COLLECTION,collectionModel} from './vehicle-collection.js';
// Presentation only: model dimensions preserve the existing gameplay footprint.
export const PAINT_FINISHES=Object.freeze({gloss:{name:'Sơn bóng',metalness:.28,roughness:.19,clearcoat:.85,clearcoatRoughness:.14},metal:{name:'Sơn kim loại',metalness:.72,roughness:.25,clearcoat:.75,clearcoatRoughness:.20},matte:{name:'Sơn mờ',metalness:.12,roughness:.82,clearcoat:.06,clearcoatRoughness:.8},pearl:{name:'Sơn ngọc trai',metalness:.38,roughness:.24,clearcoat:.92,clearcoatRoughness:.13,iridescence:.22,iridescenceIOR:1.35}});
export const VEHICLE_SURFACES=Object.freeze(['gloss','metal','matte','pearl','glass','rubber','chrome','trim','lamp','emissive']);
export const validPaint=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export const validFinish=f=>typeof f==='string'&&Object.hasOwn(PAINT_FINISHES,f);
export const finishFor=v=>validFinish(v.finish)?v.finish:collectionModel(v.id)?.finish|| (v.id==='VEH_LUX'?'pearl':v.id==='VEH_EV'?'metal':v.id==='VEH_TRUCK'||v.id==='BUS'?'matte':'gloss');
export const vehicleDimensions=id=>collectionModel(id)?{w:COLLECTION[id].w,d:COLLECTION[id].d}:({w:id==='BUS'||id==='VEH_TRUCK'?1.70:id==='VEH_LUX'?1.46:1.36,d:id==='BUS'?4.55:id==='VEH_TRUCK'?3.9:id==='VEH_LUX'?3.2:2.85});
// Distinct silhouettes, not yet branded cars. Coordinates normalized to existing collision dimensions.
export const VEHICLE_BODY_PROFILES=Object.freeze({...COLLECTION,VEH_CAR:{roof:.99,hood:.61,deck:.64,cabinFront:.22,cabinRear:-.30,roofFront:.07,roofRear:-.18,grille:true},VEH_EV:{roof:1.16,hood:.64,deck:.76,cabinFront:.26,cabinRear:-.43,roofFront:.12,roofRear:-.31,grille:false},VEH_LUX:{roof:1.04,hood:.63,deck:.66,cabinFront:.19,cabinRear:-.34,roofFront:.04,roofRear:-.23,grille:true},TAXI:{roof:1.04,hood:.61,deck:.64,cabinFront:.22,cabinRear:-.30,roofFront:.07,roofRear:-.18,grille:true}});
export function vehicleLOD(renderer,v,owned=false){const p=renderer.unit||1,dist=Math.hypot(v.pos.x-renderer.camera.x,v.pos.z-renderer.camera.z),mobile=!!renderer.mobileBudget;if(p<3.5||dist>90)return 2;if(mobile)return owned&&p>=9&&renderer.quality>0&&renderer.mobileBudget.pixels>430000?1:2;if(renderer.quality===0)return 2;if(p>=9&&(owned||dist<22)&&renderer.quality>=2)return 0;return p>=5&&dist<65?1:2;}
export const rgb=s=>{const n=parseInt(s.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const shade=(c,f)=>c.map(x=>Math.min(1,x*f));
export function withSurface(m,role,fn){const prev=m.vehicleSurface;m.vehicleSurface=role;try{return fn();}finally{m.vehicleSurface=prev;}}
const box=(m,role,...args)=>withSurface(m,role,()=>m.box(...args));
export function sculptCar(m,id,w,d,col,lod){
 const p=VEHICLE_BODY_PROFILES[id]||VEHICLE_BODY_PROFILES.VEH_CAR,near=lod<2;
 const sedan=id==='VEH_LUX',ev=id==='VEH_EV';
 const dim=near?[[ -.5,.406,.255,p.deck-.095,.084],[-.465,.46,.24,p.deck-.03,.107],
  [-.35,.493,.216,p.deck,.103],[-.17,.507,.219,Math.max(p.deck,p.hood),.100],[0,.503,.223,Math.max(p.deck,p.hood),.094],
  [.23,.502,.226,p.hood+.024,.093],[.332,.488,.23,p.hood,.096],[.449,.456,.245,p.hood-.029,.107],[.50,.395,.274,p.hood-.07,.088]]
  :[[-.50,.41,.254,p.deck-.089,.058],[-.37,.493,.22,p.deck,.065],[0,.505,.22,Math.max(p.deck,p.hood),.075],
    [.34,.49,.235,p.hood,.069],[.50,.410,.265,p.hood-.069,.060]];
 const wheelCutouts=dim.map(([z,width,sill,top,r])=>[z*d,width*w,sill,top,r]);
 roundedShell(m,wheelCutouts,'paint',col,lod);
 const profile=[ [p.cabinRear,.421,.65,.65], [p.roofRear-.047,.400,.651,p.roof-.13],
  [p.roofRear+.018,.376,.648,p.roof], [p.roofFront-.036,.367,.646,p.roof+.012],
  [p.roofFront+.026,.375,.645,p.roof-.055], [p.cabinFront,.423,.641,.641] ];
 const rings=profile.map(([z,width,base,roof])=>{
  const half=width*w;
  return {z:z*d,half,side:half*.885,base:base-.019,roof};
 });
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i],cap=i<=2||i>=4;
  for(const side of [-1,1]){
   const p0=[side*a.half,a.base,a.z],p1=[side*b.half,b.base,b.z],
     p2=[side*b.side,b.roof,b.z],p3=[side*a.side,a.roof,a.z];
   panel(m,'glass',i<3?'#385465':'#314c62',p0,p1,p2,p3);
   if(near){
    const stripe=p=>[p[0],p[1]+.016,p[2]];
    panel(m,'trim','#26343d',p0,p1,stripe(p1),stripe(p0));
   }
  }
  const xs=near?[-1,-.55,0,.55,1]:[-1,0,1];
  for(let j=1;j<xs.length;j++){
   const t=(r,u)=>[r.side*u,r.roof+.031*(1-u*u),r.z];
   panel(m,cap?'glass':'paint',cap?(i<=2?'#3d5767':'#456578'):col,t(a,xs[j-1]),t(b,xs[j-1]),t(b,xs[j]),t(a,xs[j]));
  }
 }
 if(near)for(const side of [-1,1]){
  const post=rings[3],x=side*post.half;
  panel(m,'trim','#28323b',[x,.626,post.z-.015],[x,.626,post.z+.026],
    [side*post.side,post.roof,post.z+.029],[side*post.side,post.roof,post.z-.014]);
  const doorY=sedan?.559:.53;
  box(m,'chrome',side*w*.493,doorY,-d*.034,.027,.027,.138,'#b1bdc6');
  box(m,'chrome',side*w*.492,doorY,-d*.214,.026,.027,.127,'#b1bdc6');
  const x0=side*w*.411,z0=d*.169;
  tube(m,[x0,.687,z0],[side*w*.552,.745,z0+.023],.022,.027,'trim','#232d34',lod);
  box(m,'paint',side*w*.548,.732,z0+.014,.165,.082,.127,col);
  box(m,'glass',side*w*.596,.743,z0-.055,.043,.054,.016,'#587788');
  if(lod===0){
   const flank=side*w*.506;
   panel(m,'trim','#344049',[flank,.256,-d*.133],[flank,.535,-d*.135],[flank,.534,-d*.131],[flank,.254,-d*.129]);
  }
 }
 const z=d*.504;
 box(m,'trim',0,.261,z,w*.734,.091,.045,'#232b33');
 box(m,'trim',0,.257,-z,w*.732,.10,.047,'#283138');
 const width=sedan?w*.46:ev?w*.50:w*.40;
 if(ev){
  box(m,'trim',0,.327,z,w*.59,.088,.022,'#2a343f');
  if(near)box(m,'chrome',0,.527,z+.011,width,.013,.015,'#adbfc7');
 }else{
  const h=sedan?.152:.106;
  panel(m,'trim','#24303a',[-width*.52,.382,z],[width*.52,.382,z],
    [width*.66,.382+h,z],[-width*.66,.382+h,z]);
  if(near)for(let k=0;k<(sedan?5:3);k++)box(m,'chrome',0,.405+k*.023,z+.019,width*(1+k*.032),.007,.012,'#a5b5be');
 }
 if(lod===0){
  for(const side of [-1,1])tube(m,[side*w*.244,.667,d*.210],[side*w*.126,.788,d*.149],.009,.006,'trim','#26343d',lod);
  if(id==='VEH_LUX')box(m,'chrome',0,.553,-z,.72,.021,.015,'#a4b1b8');
 }
}
// A deterministic tiny local studio environment, not realtime reflections of the city.
export function vehicleEnvironmentPixels(w=128,h=64){const data=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=y/(h-1),u=x/w,sky=Math.max(0,1-v*1.6),band=Math.exp(-(((v-.45)/.055)**2)),panel=(Math.cos((u-.23)*Math.PI*2)>.87||Math.cos((u-.73)*Math.PI*2)>.93)?Math.exp(-(((v-.28)/.16)**2)):0;const c=[52+sky*104+band*70+panel*100,60+sky*118+band*63+panel*94,64+sky*145+band*54+panel*84];data.set([...c.map(a=>Math.min(255,Math.round(a))),255],(y*w+x)*4);}return data;}
// Explicit surface tags stay parallel to the triangle stream even when vertices are transformed.
export function createVehicleBatch(Mesh){return new(class extends Mesh{constructor(){super();this.tags=[];this.finish='gloss';this.paint='#ffffff';this.vehicleSurface=null;}beginVehicle(col,finish){this.paint=col.toLowerCase();this.finish=finish;}role(color){if(this.vehicleSurface)return this.vehicleSurface==='paint'?this.finish:this.vehicleSurface;const key=(typeof color==='string'?color:'#'+color.map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('')).toLowerCase();if(['#436674','#648d9d','#759aa7','#537c8b','#547888','#486775','#315363','#314c60','#456676'].includes(key))return 'glass';if(['#263238','#252b30'].includes(key))return 'rubber';if(['#9ba9ab','#d0d5d2','#a5b1ae','#8b9b9e','#87969a','#a7b0ad','#b6c3c9'].includes(key))return 'chrome';if(['#fff4bb','#fff4ad','#ff553b','#ff3028','#ff4737','#ffba32','#ff5043','#4eafff','#ffcf62'].includes(key))return 'emissive';if(['#d9e4df','#e4e8dd','#9f3835','#a63431'].includes(key))return 'lamp';return 'trim';}tri(a,b,c,col){this.tags.push(VEHICLE_SURFACES.indexOf(this.role(col)));super.tri(a,b,c,col);}box(...args){const prev=this.vehicleSurface;this.vehicleSurface=this.role(args[6]);try{super.box(...args);}finally{this.vehicleSurface=prev;}}})();}

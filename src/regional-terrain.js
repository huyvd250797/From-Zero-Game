import {WORLD,CORE_SIZE,inCore,coordinateNoise,terrainHeight,terrainMaterial,roadRows,roadHeight,regionalRoadAt,regionalSiteRows,regionalSites,portals,pedestrianPortals,pedestrianHeight} from './regional-world.js';
import {drawArchitecture,urbanTree} from './city-architecture.js';

const colors={water:[.18,.41,.54],sand:[.73,.68,.49],rock:[.48,.47,.43],forest:[.30,.43,.30],field:[.56,.59,.32],earth:[.53,.54,.42],grass:[.42,.55,.36]};
const asphalt=[.23,.27,.31],shoulder=[.46,.48,.42];
const paint=[.88,.84,.64];
const sitesByChunk=new Map();
for(const site of regionalSites){
 const key=`${Math.floor(site.x/32)*32}:${Math.floor(site.z/32)*32}`;
 if(!sitesByChunk.has(key))sitesByChunk.set(key,[]);
 sitesByChunk.get(key).push(site);
}
const chunksBySize=new Map();
function chunks(size){
 if(!chunksBySize.has(size)){
  const rows=new Map();
  for(let z=WORLD.min;z<WORLD.max;z+=size)for(let x=WORLD.min;x<WORLD.max;x+=size){
   if(inCore(x,z))continue;
   const id=`REG:${size}:${x}:${z}`;
   rows.set(`${x}:${z}`,{id,x,z,w:size,d:size,regional:true,coarse:size!==32,sites:size===32?sitesByChunk.get(`${x}:${z}`)||[]:[]});
  }
  chunksBySize.set(size,rows);
 }
 return chunksBySize.get(size);
}
export const regionalChunkCount=((WORLD.span/32)**2-(CORE_SIZE/32)**2);
export function regionalChunksAround(camera,width,height,unit){
 const size=camera.zoom<.45?96:32;
 const radius=Math.min(WORLD.span,Math.hypot(width,height)/Math.max(1,unit)*.90+96);
 const rows=chunks(size),out=[];
 for(let z=Math.max(WORLD.min,Math.floor((camera.z-radius)/size)*size);z<Math.min(WORLD.max,camera.z+radius+size);z+=size)
  for(let x=Math.max(WORLD.min,Math.floor((camera.x-radius)/size)*size);x<Math.min(WORLD.max,camera.x+radius+size);x+=size){
   const c=rows.get(`${x}:${z}`);if(c)out.push(c);
  }
 return out;
}
const meshHeight=(x,z)=>Math.max(-.015,terrainHeight(x,z));
function tint(color,k){return color.map(v=>v*k);}
function groundTint(x,z){
 const h=terrainHeight(x,z),key=terrainMaterial(x,z,h);
 if(key==='water')return tint(colors.water,.85+Math.max(0,.15+h*.011));
 if(key==='sand')return tint(colors.sand,.94+.06*Math.sin(z/13));
 if(key==='field')return tint(colors.field,.91+.08*Math.sin((x+z*.18)/4));
 const a=colors[key],b=colors.grass,t=.28+.13*Math.sin(x/14)*Math.cos(z/17);
 return a.map((n,i)=>n+(b[i]-n)*t);
}
function drawRoad(m,road,c){
 const vertical=road.vertical,axis=vertical?'z':'x',cross=vertical?'x':'z';
 const lo=c[axis],hi=lo+(vertical?c.d:c.w),lateral=road.a[cross];
 const left=c[cross],right=left+(vertical?c.w:c.d);
 const start=Math.max(lo,Math.min(road.a[axis],road.b[axis]));
 const end=Math.min(hi,Math.max(road.a[axis],road.b[axis]));
 if(start>=end||lateral+road.width/2+.8<=left||lateral-road.width/2-.8>=right)return;
 const strip=(from,to,offsetL,offsetR,y,col)=>{
  const l=Math.max(left,lateral+offsetL),r=Math.min(right,lateral+offsetR);
  if(l>=r||to<=from)return;
  const point=(along,k)=>{
   const x=vertical?k:along,z=vertical?along:k;
   const center=roadHeight(road,x,z);
   return [x,(road.tunnel?center:Math.max(center,terrainHeight(x,z)))+y,z];
  };
  m.quad(point(from,l),point(from,r),point(to,r),point(to,l),col);
 };
 for(let a=start;a<end;a+=4){
  const b=Math.min(end,a+4),half=road.width/2;
  strip(a,b,-half-.7,half+.7,.11,shoulder);
  strip(a,b,-half,half,vertical?.15:.152,asphalt);
  if(road.bridge){
   strip(a,b,-half,-half+.16,.65,shoulder);strip(a,b,half-.16,half,.65,shoulder);
   if(a%12===0&&lateral>=left&&lateral<right){
    const x=vertical?lateral:a,z=vertical?a:lateral,base=meshHeight(x,z);
    const rise=roadHeight(road,x,z)-base;
    if(rise>.4)m.box(x,base,z,.63,rise,.63,'#7a7d72');
   }
  }
  if(road.tunnel&&(a===Math.min(road.a[axis],road.b[axis])||b===Math.max(road.a[axis],road.b[axis]))&&lateral>=left&&lateral<right){
   const k=a===Math.min(road.a[axis],road.b[axis])?a:b;
   const x=vertical?lateral:k,z=vertical?k:lateral,base=roadHeight(road,x,z);
   for(const side of [-1,1])m.box(x+(vertical?side*half:0),base,z+(vertical?0:side*half),.42,2.9,.42,'#777d78');
   m.box(x,base+2.9,z,vertical?road.width+.6:.48,.28,vertical?.48:road.width+.6,'#777d78');
  }
  const lanes=road.lanes;
  for(let lane=1;lane<lanes;lane++){
   const l=-half+lane*road.width/lanes;
   for(let d=6*Math.floor(a/6);d<b;d+=6){
    const f=Math.max(a,d),t=Math.min(b,d+3);
    if(t>f&&f>Math.min(road.a[axis],road.b[axis])+3&&t<Math.max(road.a[axis],road.b[axis])-3)
     strip(f,t,l-.057,l+.057,.18,paint);
   }
  }
 }
}
function drawWalkways(m,c){
 for(const p of pedestrianPortals){
  const axis=p.vertical?'z':'x',cross=p.vertical?'x':'z',lo=c[axis],hi=lo+(p.vertical?c.d:c.w),k=p.city[cross];
  const start=Math.max(lo,Math.min(p.city[axis],p.outer[axis])),end=Math.min(hi,Math.max(p.city[axis],p.outer[axis]));
  if(start>=end||k+.79<=c[cross]||k-.79>=c[cross]+(p.vertical?c.w:c.d))continue;
  const point=(a,b,y)=>{const x=p.vertical?b:a,z=p.vertical?a:b;return [x,pedestrianHeight(x,z)+y,z];};
  for(let a=start;a<end;a+=2){
   const b=Math.min(end,a+2);
   m.quad(point(a,k-.78,.09),point(a,k+.78,.09),point(b,k+.78,.09),point(b,k-.78,.09),shoulder);
   for(const e of [-.78,.78])m.quad(point(a,k+e,.08),point(b,k+e,.08),point(b,k+e,.7),point(a,k+e,.7),[.57,.63,.58]);
  }
 }
}
export function drawPortalRoads(m,c){drawWalkways(m,c);
 for(const p of portals){
  const r=regionalRoadAt(p.outer.x+(p.city.x-p.outer.x)*.8,p.outer.z+(p.city.z-p.outer.z)*.8);
  if(r?.portal===p.id)drawRoad(m,r,c);
 }
}
export function drawRegionalChunk(m,c,low,{streetTrees=null}={}){
 const coarse=c.coarse,step=coarse?8:4;
 for(let z=c.z;z<c.z+c.d;z+=step)for(let x=c.x;x<c.x+c.w;x+=step){
  const h=(a,b)=>[a,meshHeight(a,b),b];
  m.quad(h(x,z),h(x+step,z),h(x+step,z+step),h(x,z+step),groundTint(x+step/2,z+step/2));
 }
 // Index cells are smaller than an overview tile. Deduplicate roads at the cell boundary.
 const roads=new Set();
 for(let z=c.z+1;z<c.z+c.d;z+=32)for(let x=c.x+1;x<c.x+c.w;x+=32)for(const r of roadRows(x,z))roads.add(r);
 for(const r of roads)drawRoad(m,r,c);
 drawWalkways(m,c);
 if(coarse)return;
 for(const site of c.sites){
  const base=terrainHeight(site.x,site.z);
  const x=site.door[0],z=site.door[1],d=Math.hypot(x-site.access.x,z-site.access.z);
  const dx=(x-site.access.x)/(d||1),dz=(z-site.access.z)/(d||1);
  const road=regionalRoadAt(site.access.x,site.access.z);
  for(let t=(road?.width??6.6)/2+.1;t<d;t+=2){
   const point=(along,v)=>{
    const s=site.access.x+along*dx-v*dz,k=site.access.z+along*dz+v*dx;
    return [s,meshHeight(s,k)+.19,k];
   };
   const b=Math.min(d,t+2);
   m.quad(point(t,-1.2),point(t,1.2),point(b,1.2),point(b,-1.2),shoulder);
  }
  const begin=m.v.length;
  if(site.h)drawArchitecture(m,site,low);
  else m.box(site.x,.03,site.z,site.w,.08,site.d,site.planned?'#85867d':'#88a37e');
  for(let i=begin+1;i<m.v.length;i+=6)m.v[i]+=base;
 }
 for(let j=0;j<(low?3:7);j++){
  const x=c.x+3+coordinateNoise(c.x+j,c.z,31)*26,z=c.z+3+coordinateNoise(c.x,c.z+j,37)*26;
  const key=terrainMaterial(x,z),y=terrainHeight(x,z);
  if(!['forest','grass','field'].includes(key)||regionalRoadAt(x,z,2.5)||
     regionalSiteRows(x,z).some(p=>Math.hypot(p.x-x,p.z-z)<8))continue;
  const type=j%3;
  if(streetTrees)streetTrees.push({x,y,z,type});
  else {const begin=m.v.length;urbanTree(m,x,z,type,low);for(let i=begin+1;i<m.v.length;i+=6)m.v[i]+=y;}
 }
}

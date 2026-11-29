import {roadNetwork,roadPoint,walkable,buildings,SIZE} from './world.js';
import {groundHeight,regionalRoads,roadProjection,regionalSites} from './regional-world.js';

export const METRO=Object.freeze({id:'M1',name:'M1 · Trung tâm – Sân bay',color:'#278ed6',open:330,close:1380,
 capacity:72,seatCapacity:72,standingCapacity:0,worldUnitsPerMeter:.15,cars:3,carLength:3.25,coupler:.22,length:10.19,maxSpeed:2.1,acceleration:.135,
 blockLength:24,dwell:22,graphVersion:1,metersPerMinute:60});
const artery=roadNetwork.find(r=>r.id==='ROD_X_144');
const center=z=>z<SIZE?roadPoint(artery,z).x:144;
const height=z=>10+Math.max(0,groundHeight(center(z),z));
const points=[];
const push=(x,z)=>points.push({x,y:height(z),z});
for(let z=18;z<=700;z+=2)push(center(z)+4,z);
// Continuous half circles connect the two dedicated directions.
for(let i=1;i<=32;i++){const a=Math.PI*i/32;push(144+4*Math.cos(a),700+4*Math.sin(a));}
for(let z=698;z>=18;z-=2)push(center(z)-4,z);
for(let i=1;i<=32;i++){const a=Math.PI+Math.PI*i/32;push(center(18)+4*Math.cos(a),18+4*Math.sin(a));}
const distances=[0];
for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y,points[i].z-points[i-1].z));
export const RAIL=Object.freeze({points,distances,length:distances.at(-1),version:METRO.graphVersion});
export function railPose(distance){
 const s=((distance%RAIL.length)+RAIL.length)%RAIL.length;
 let lo=0,hi=distances.length-1;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(distances[mid]<=s)lo=mid;else hi=mid;}
 const a=points[lo],b=points[lo+1],f=(s-distances[lo])/(distances[lo+1]-distances[lo]||1);
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,
 yaw:Math.atan2(b.x-a.x,b.z-a.z),pitch:Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),layer:'rail'};
}
export function carPose(train,index=0,bogie=0){
 return railPose(train.s-index*(METRO.carLength+METRO.coupler)-bogie);
}
const defs=[
 ['Trung tâm An Lạc',36,'central'],['Quảng trường',96,'standard'],['Khu thương mại',160,'standard'],
 ['Đại học An Lạc',240,'interchange'],['Khu dân cư Nam',336,'standard'],['Công nghiệp Nam',440,'standard'],
 ['Trung chuyển sân bay',560,'interchange'],['Sân bay quốc tế An Lạc',690,'airport']
];
function nearestAlong(x,z,dir){
 let nearest=0,gap=Infinity;
 for(let i=0;i<points.length;i++){
  const p=points[i];if(dir===1&&i>342||dir===-1&&i<373)continue;
  const d=Math.hypot(p.x-x,p.z-z);
  if(d<gap){gap=d;nearest=distances[i];}
 }
 return nearest;
}
export const STATIONS=Object.freeze(defs.map(([name,z,kind],i)=>{
 const x=center(z),y=height(z),target={x:x-8,z:z-5};
 let entry=null;
 if(kind==='airport')entry={x:141,z:708};
 else for(let r=0;r<=7&&!entry;r++)for(let dx=-r;dx<=r&&!entry;dx++)for(let dz=-r;dz<=r&&!entry;dz++)
  if(walkable(target.x+dx,target.z+dz))entry={x:target.x+dx,z:target.z+dz};
 if(!entry)throw Error('Metro entrance unavailable: '+name);
 const platforms=[1,-1].map(dir=>({id:'M1-'+(i+1)+'-'+dir,dir,
  stop:nearestAlong(x+dir*4,z,dir)+METRO.length/2-.5,
  point:{x:x+dir*2.45,y:y+.9,z},capacity:90}));
 return {id:'M1-S'+String(i+1).padStart(2,'0'),code:'M1-'+String(i+1).padStart(2,'0'),
  name,kind,index:i,x,z,y,entry,door:[entry.x,entry.z],w:12,d:18,type:'BTY_METRO',icon:'🚇',
  district:i<5?'DST_CENTER':'REG_7_4',hours:[METRO.open,METRO.close],platforms};
}));
export const station=id=>STATIONS.find(s=>s.id===id);
export const metroPlaces=STATIONS.map(s=>({...s,x:s.entry.x,z:s.entry.z,name:'Ga Metro '+s.name}));
export const nearStation=pos=>STATIONS.find(s=>Math.hypot(s.entry.x-pos.x,s.entry.z-pos.z)<3);
export const DEPOT={id:'M1-DEPOT',x:144,z:6,y:10,slots:4,name:'Depot An Lạc'};
export const blockCount=Math.ceil(RAIL.length/METRO.blockLength);
export function blocksFor(s,ahead=0){
 const start=((s-METRO.length)%RAIL.length+RAIL.length)%RAIL.length;
 const end=((s+ahead+.5)%RAIL.length+RAIL.length)%RAIL.length;
 const a=Math.floor(start/METRO.blockLength),b=Math.floor(end/METRO.blockLength);
 const out=[];
 if(start<=end){for(let i=a;i<=b;i++)out.push(i);}
 else {for(let i=a;i<blockCount;i++)out.push(i);for(let i=0;i<=b;i++)out.push(i);}
 return out;
}
export const nextStop=(index,dir)=>index+dir;
export const directionFor=(from,to)=>station(to).index>station(from).index?1:-1;
export const fareFor=(from,to)=>8000+Math.abs(station(from).index-station(to).index)*1000;
export function stationWalk(s,dir){
 const p=s.platforms.find(p=>p.dir===dir).point,e=s.entry,base=groundHeight(e.x,e.z);
 return [{...e,y:base,floor:0},{x:e.x,y:base,z:s.z-7,floor:0},
  {x:s.x-2.4,y:s.y/2,z:s.z-7,floor:1},{x:s.x-2.4,y:s.y+.9,z:s.z+6,floor:2},
  {...p,floor:2}];
}
function clearPier(x,z){
 if(!walkable(x,z))return false;
 for(const r of roadNetwork){
  const p=roadPoint(r,r.axis==='x'?z:x);
  if(Math.hypot(x-p.x,z-p.z)<r.width/2+.8)return false;
 }
 if(regionalRoads.some(r=>{const p=roadProjection(r,x,z);return Math.hypot(p.x-x,p.z-z)<r.width/2+.8;}))return false;
 return ![...buildings,...regionalSites].some(b=>Math.abs(x-b.x)<(b.w||6)/2+1&&Math.abs(z-b.z)<(b.d||6)/2+1);
}
export const PIERS=[];
for(let z=27;z<700;z+=18){
 for(const x of [center(z)-7,center(z)+7,center(z)-10,center(z)+10]){
  if(clearPier(x,z)){PIERS.push({x,z,y:groundHeight(x,z),top:height(z),center:center(z)});break;}
 }
}
export function layoutIssues(){
 const out=[];
 for(const s of STATIONS)if(!walkable(s.entry.x,s.entry.z))out.push('entry:'+s.id);
 for(const p of PIERS)if(!clearPier(p.x,p.z))out.push('pier:'+p.z);
 for(let i=0;i<points.length;i++){
  const p=points[i];
  for(const b of buildings){
   if(Math.abs(p.x-b.x)<b.w/2+.7&&Math.abs(p.z-b.z)<b.d/2+.7&&p.y<b.h+1)out.push('rail-building:'+b.id);
  }
 }
 return [...new Set(out)];
}

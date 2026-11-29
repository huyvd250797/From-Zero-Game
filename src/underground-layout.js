import {METRO as BASE} from './metro-layout.js';
import {nearestWalkable,walkable} from './world.js';
import {groundHeight} from './regional-world.js';
export const METRO={...BASE,id:'M2',name:'M2 · Chợ – Dân cư Đông',color:'#e38a32'};
const points=[];
for(let x=32;x<=360;x+=2)points.push({x,y:-12,z:100});
for(let i=1;i<=32;i++){const a=Math.PI*i/32;points.push({x:360+4*Math.sin(a),y:-12,z:96+4*Math.cos(a)});}
for(let x=358;x>=32;x-=2)points.push({x,y:-12,z:92});
for(let i=1;i<=32;i++){const a=Math.PI*i/32;points.push({x:32-4*Math.sin(a),y:-12,z:96-4*Math.cos(a)});}
const distances=[0];
for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));
export const RAIL={points,distances,length:distances.at(-1),version:1};
export function railPose(s){
 s=((s%RAIL.length)+RAIL.length)%RAIL.length;
 let i=0;while(i<points.length-2&&distances[i+1]<s)i++;
 const a=points[i],b=points[i+1],f=(s-distances[i])/(distances[i+1]-distances[i]||1);
 return {x:a.x+(b.x-a.x)*f,y:-12,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z),pitch:0,layer:'rail'};
}
export const carPose=(t,i=0,bogie=0)=>railPose(t.s-i*(METRO.carLength+METRO.coupler)-bogie);
const defs=[[48,'Chợ An Lạc'],[112,'Bệnh viện'],[144,'Trung chuyển Quảng trường'],[208,'Khu thương mại Đông'],[272,'Dân cư Đông'],[352,'Ven sông']];
export const STATIONS=defs.map(([x,name],i)=>{
 const entry=i===2?{x:138,z:89}:nearestWalkable(x-8,89);
 const s=points.reduce((best,p,j)=>Math.abs(p.x-x)+Math.abs(p.z-100)<best.gap?{gap:Math.abs(p.x-x)+Math.abs(p.z-100),s:distances[j]}:best,{gap:Infinity,s:0}).s;
 const back=points.reduce((best,p,j)=>Math.abs(p.x-x)+Math.abs(p.z-92)<best.gap?{gap:Math.abs(p.x-x)+Math.abs(p.z-92),s:distances[j]}:best,{gap:Infinity,s:0}).s;
 return {id:'M2-S0'+(i+1),code:'M2-0'+(i+1),index:i,name,kind:i===2?'central':i===5?'airport':'standard',x,z:96,y:-12,entry,door:[entry.x,entry.z],type:'BTY_METRO',icon:'🚇',hours:[330,1380],
 platforms:[1,-1].map((dir,j)=>({id:'M2-P'+i+'-'+dir,dir,stop:(j?back:s)+METRO.length/2-.5,point:{x:x,z:96+dir*2.45,y:-11.1},capacity:90}))};
});
export const station=id=>STATIONS.find(s=>s.id===id);
export const directionFor=(a,b)=>station(b).index>station(a).index?1:-1;
export const fareFor=(a,b)=>8000+Math.abs(station(a).index-station(b).index)*1000;
export const PIERS=[];
export const DEPOT={id:'M2-DEPOT',x:20,z:96,y:-12,slots:[0,1,2,3].map(i=>({x:16+i*3,y:-12,z:88})),
 path:i=>[{x:16+i*3,y:-12,z:88},{x:30,y:-12,z:88},railPose(0)]};
export function blocksFor(s,ahead=0){
 const set=new Set();
 for(let d=-METRO.length;d<=ahead+1;d+=.5)set.add(Math.floor((((s+d)%RAIL.length)+RAIL.length)%RAIL.length/METRO.blockLength));
 return [...set];
}
export function stationWalk(s,dir){
 const e=s.entry;
 return [{...e,y:groundHeight(e.x,e.z),floor:0},{x:e.x,y:-5,z:96,floor:'B1'},
 {x:s.x,y:-5,z:96,floor:'B1'},{...s.platforms.find(p=>p.dir===dir).point,floor:'B2'}];
}
export const metroPlaces=STATIONS.map(s=>({...s,x:s.entry.x,z:s.entry.z,name:'Ga ngầm '+s.name}));
export const nearStation=p=>STATIONS.find(s=>Math.hypot(p.x-s.entry.x,p.z-s.entry.z)<3);

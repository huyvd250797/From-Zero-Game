// Navigation presentation: game minutes, world metres; no mutations to canonical saves.
import {distance,routeLength,segmentClear} from './navigation.js';
import {roadAt,motorwayCruiseSpeed} from './road-rules.js';
import {highwaySegment} from './road-standards.js';
import {config} from './master-data.js';
import {sidewalkRoute,peakFactor} from './mobility.js';
import {roadRoute} from './transport.js';
import {pedestrianCrossings,roadSurfaces} from './junction-layout.js';
export const NAV_PREF_KEY='from-zero.navigation.v1';
export function navPrefs(raw){return {adaptive:raw?.adaptive!==false,heading:raw?.heading!==false,route:raw?.route!==false,zoom:Number.isFinite(raw?.zoom)?Math.max(.25,Math.min(7,raw.zoom)):null,yaw:Number.isFinite(raw?.yaw)?((raw.yaw%360)+360)%360:null};}
export function nextManeuver(start,path){let p=start,dist=0,heading=null,acc=0,begin=0;for(let i=0;i<path.length;i++){const a=path[i],d=distance(p,a);if(d<.02)continue;const h=Math.atan2(a.x-p.x,a.z-p.z);if(heading!==null){const delta=Math.atan2(Math.sin(h-heading),Math.cos(h-heading))*180/Math.PI;if(Math.abs(delta)<2){if(d>4){acc=0;begin=dist;}}else{if(!acc||Math.sign(acc)!==Math.sign(delta)){acc=0;begin=dist;}acc+=delta;if(Math.abs(acc)>=38)return {kind:Math.abs(acc)>150?'uturn':acc>0?'left':'right',distance:begin};}}heading=h;dist+=d;p=a;}return {kind:'arrive',distance:dist};}
export function routeMinutes(start,path,speed,vehicle=false,minute=null){
 let minutes=0,p=start;
 const traffic=vehicle&&Number.isFinite(minute)?peakFactor(minute):1;
 for(const q of path){
  const length=distance(p,q),n=vehicle?Math.max(1,Math.ceil(length/4)):1;
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,road=vehicle?roadAt({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t}):null;
   const max=typeof vehicle==='string'?motorwayCruiseSpeed(road,vehicle,speed):speed;
   const cap=vehicle?(road?.kmh??25)/3.6:Infinity;
   minutes+=length/n/Math.max(.1,Math.min(max,cap)*traffic)*config.realSecondsPerMinute;
  }
  p=q;
 }
 return minutes;
}
export function navigationSnapshot({pos,path=[],minute,speed=6,vehicle=false,transit=null,manual=false,extraMinutes=0,extraDistance=0,trafficFactor=1}){if(transit){const s=transit.sample,q=transit.quote;if(!s||!q||s.done)return null;const l=q.legs[s.index],next=q.legs[s.index+1],remaining=routeLength(pos,s.path||[])+q.legs.slice(s.index+1).reduce((a,b)=>a+b.length,0);const kind=s.kind==='wait'?'wait':s.kind==='taxi-wait'?'taxi-wait':s.kind==='board'?'board':s.kind==='alight'?'alight':s.kind==='bus-stop'?'bus-stop':s.kind==='bus'?'bus':s.kind==='taxi'?'taxi':nextManeuver(pos,s.path||[]).kind;return {kind,distance:remaining,turnDistance:nextManeuver(pos,s.path||[]).distance,minutes:Math.max(0,q.end-minute),arrival:q.end,wait:s.wait,line:s.line||next?.line||q.legs.slice(s.index).find(x=>x.line)?.line,stop:l?.to||next?.to,capacity:s.capacity,occupancy:s.occupancy};}if(manual)return {kind:'manual',distance:null,minutes:null,arrival:null};if(!path.length)return null;const turn=nextManeuver(pos,path),minutes=routeMinutes(pos,path,speed,vehicle,minute)*(vehicle?Math.max(1,Math.min(1.8,trafficFactor)):1)+extraMinutes;return {kind:turn.kind,turnDistance:turn.distance,distance:routeLength(pos,path)+extraDistance,minutes,arrival:minute+minutes};}
export const NAV_LABELS={left:'Rẽ trái',right:'Rẽ phải',uturn:'Quay đầu',arrive:'Đi tiếp đến điểm đích',manual:'Đang tự điều khiển · thả để tính lại đường',wait:'Chờ xe buýt','taxi-wait':'Chờ taxi',board:'Lên xe',alight:'Xuống xe','bus-stop':'Dừng tại trạm',bus:'Đi xe buýt',taxi:'Đi taxi'};
export const NAV_ICONS={left:'↰',right:'↱',uturn:'↶',arrive:'↑',manual:'↻',wait:'◷','taxi-wait':'◷',board:'↑',alight:'↓','bus-stop':'◷',bus:'▣',taxi:'▣'};
export class NavigationHistory{constructor(){this.rows=[];}clear(){this.rows=[];}add(id,name,minute,mode){if(!id||!name)return;this.rows=[{id,name,minute,mode},...this.rows.filter(r=>r.id!==id)].slice(0,12);}}
// Prefer a nearby marked crossing if a straight pedestrian leg crosses a road.
// Only replace with a fully walkable, highway-free detour of bounded length.
export function preferCrossings(start,route){if(!route?.path?.length)return route;const path=[];let a=start;const crossings=pedestrianCrossings();const safe=(p,q)=>segmentClear(p,q)&&!highwaySegment(p,q);for(const b of route.path){const len=distance(a,b);if(len>3){const candidates=[];for(let t=.15;t<.95;t+=.12){const mid={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};for(const s of roadSurfaces(mid)){const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,d=Math.hypot(dx,dz);if(!d)continue;const normal=p=>((p.x-s.a.x)*-dz+(p.z-s.a.z)*dx)/d;if(normal(a)*normal(b)>=0||Math.min(Math.abs(normal(a)),Math.abs(normal(b)))<s.width/2-.2)continue;for(const c of crossings){if(c.roadId!==s.road.id||distance(c,mid)>12)continue;const ends=[...c.ends].sort((p,q)=>distance(p,a)-distance(q,a)),cost=distance(a,ends[0])+distance(ends[0],ends[1])+distance(ends[1],b);if(cost>len*1.35+3||!safe(a,ends[0])||!safe(ends[0],ends[1])||!safe(ends[1],b))continue; // connectors must stay on their side of this road
if(normal(a)*normal(ends[0])<=0||normal(b)*normal(ends[1])<=0)continue;candidates.push({ends,cost});}}}candidates.sort((x,y)=>x.cost-y.cost);if(candidates.length)path.push(...candidates[0].ends);}path.push({...b});a=b;}return {...route,path,length:routeLength(start,path)};}

// One recalculation from the actual player position to the original immutable target.
export function replanNavigation(pos,target,vehicle=null){if(!target)return null;const route=vehicle?roadRoute(pos,target,vehicle):preferCrossings(pos,sidewalkRoute(pos,target));return route?{...route,target:{...route.target},path:route.path.map(p=>({...p}))}:null;}

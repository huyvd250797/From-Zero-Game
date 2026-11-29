// Read-through adapters. Existing registries remain authoritative; no duplicate vehicles or clocks.
import {STATIONS as M1,METRO as M1DEF,RAIL as R1,fareFor as fare1} from './metro-layout.js';
import {STATIONS as M2,METRO as M2DEF,RAIL as R2,fareFor as fare2} from './underground-layout.js';
import {metroReport} from './metro.js';
import {undergroundEngine} from './underground.js';
import {BUS_LINES,busStations} from './bus-stations.js';
import {PORTS} from './maritime-chart.js';
import {planRoute} from './navigation.js';
import {regionalRoute} from './regional-navigation.js';
import {inCore} from './regional-world.js';
import {config} from './master-data.js';
export function transitNetwork(s){
 const stops=[...M1.map(p=>({...p,mode:'metro-elevated',lineId:'M1',spaceId:p.id+':platform'})),...M2.map(p=>({...p,mode:'metro-underground',lineId:'M2',spaceId:p.id+':B2'})),
 ...busStations().map(p=>({id:'BUS:'+p.id,name:p.name,mode:'bus',entry:p.door,platforms:p.platforms})),
 ...['mainland','island'].map(id=>({id:'FERRY:'+id,name:PORTS[id].name,mode:'ferry',entry:PORTS[id].shore}))];
 const reports=[metroReport(s.metro),undergroundEngine.metroReport(s.underground)].filter(Boolean);
 return {version:1,at:s.minutes,stops,lines:[{id:'M1',mode:'metro-elevated'},{id:'M2',mode:'metro-underground'},...BUS_LINES.map(l=>({...l,mode:'bus'}))],
 vehicles:[...reports.flatMap(r=>r.fleet.map(t=>({...t,mode:r.route}))),...Object.values(s.maritime?.ships||{}).filter(v=>v.kind==='ferry').map(v=>({...v,mode:'ferry'}))],
 limitations:['Taxi pickup dispatch is not unified','Ferry and aviation retain their own ticketing','Planner previews Metro and walk only; no unified executor']};
}
const routeCache=new Map();
function walking(a,b){
 const key=[a.x,a.z,b.x,b.z].join(':');if(routeCache.has(key))return routeCache.get(key);
 const result=inCore(a.x,a.z)&&inCore(b.x,b.z)?planRoute(a,b,'walk'):regionalRoute(a,b,'walk');
 if(!result)return null;const path=[a,...result.path];const distance=path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
 const value={mode:'walk',path,minutes:distance/1.4/config.realSecondsPerMinute,fare:0};routeCache.set(key,value);if(routeCache.size>96)routeCache.delete(routeCache.keys().next().value);return value;
}
// Bounded heuristic preview: two nearest entrance pairs on each actual line, plus one validated interchange.
// Does not sell a ticket or move an actor; estimated wait explicitly remains uncertain under demand dispatch.
export function metroRoutePreview(s,destination){
 const minute=s.minutes%1440;if(minute<M1DEF.open||minute>=M1DEF.close)return {options:[],reason:'METRO_CLOSED'};
 const options=[];const nearest=(p,stations)=>stations.slice().sort((a,b)=>Math.hypot(p.x-a.entry.x,p.z-a.entry.z)-Math.hypot(p.x-b.entry.x,p.z-b.entry.z)).slice(0,2);
 const ride=(from,to,stops,def,rail,fare)=>{
  const dir=to.index>from.index?1:-1,a=from.platforms.find(p=>p.dir===dir).stop,b=to.platforms.find(p=>p.dir===dir).stop;
  const length=(b-a+rail.length)%rail.length;
  return {mode:def.id,origin:from.id,destination:to.id,direction:dir,fare:fare(from.id,to.id),
   minutes:length/def.maxSpeed/config.realSecondsPerMinute+Math.abs(to.index-from.index)*(Math.max(20,def.dwell/config.realSecondsPerMinute)+3),estimated:true};
 };
 for(const [stops,def,rail,fare,m] of [[M1,M1DEF,R1,fare1,s.metro],[M2,M2DEF,R2,fare2,s.underground]]){
  if(!m||m.incident)continue;
  for(const a of nearest(s.pos,stops))for(const b of nearest(destination,stops)){
   if(a===b)continue;const first=walking(s.pos,a.entry),last=walking(b.entry,destination);if(!first||!last)continue;
   const legs=[first,ride(a,b,stops,def,rail,fare),last];options.push({legs,minutes:legs.reduce((n,l)=>n+l.minutes,0),fare:legs.reduce((n,l)=>n+l.fare,0),transfers:0,firstEntrance:a.entry});
  }
 }
 if(s.metro&&!s.metro.incident&&s.underground&&!s.underground.incident){
  for(const reverse of [false,true]){
   const [as,bs,ad,bd,ar,br,af,bf,ai,bi]=reverse?[M1,M2,M1DEF,M2DEF,R1,R2,fare1,fare2,M1[1],M2[2]]:[M2,M1,M2DEF,M1DEF,R2,R1,fare2,fare1,M2[2],M1[1]];
   const a=nearest(s.pos,as)[0],b=nearest(destination,bs)[0];if(a===ai||b===bi)continue;
   const first=walking(s.pos,a.entry),transfer=walking(ai.entry,bi.entry),last=walking(b.entry,destination);if(!first||!transfer||!last)continue;
   const legs=[first,ride(a,ai,as,ad,ar,af),{...transfer,mode:'walk-transfer',outsidePaidZone:true},ride(bi,b,bs,bd,br,bf),last];
   options.push({legs,minutes:legs.reduce((n,l)=>n+l.minutes,0),fare:legs.reduce((n,l)=>n+l.fare,0),transfers:1,firstEntrance:a.entry});
  }
 }
 return {options:options.sort((a,b)=>a.minutes-b.minutes).slice(0,4),reason:options.length?null:'NO_VALID_METRO_PATH',estimated:true,cache:routeCache.size};
}

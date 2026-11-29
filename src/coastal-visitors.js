import {BEACHES,beachEntrance,flag,moveInWater,tide,waterMode} from './coastal-water.js';
import {coastline,regionalPlace} from './regional-world.js';
import {climateAt} from './dynamic-climate.js';
import {config} from './master-data.js';
import {segmentClear} from './navigation.js';

const mixes=[BEACHES[0],BEACHES[1],BEACHES[2]];
export function coastalVisit(person,minutes){
 const day=Math.floor(minutes/1440),id=Number(person.id.match(/\d+$/)?.[0]||0);
 const dow=new Date(Date.UTC(config.startYear,0,1+day)).getUTCDay();
 if(dow!==0&&dow!==6||id%7!==0||!person.vehicle)return null;
 const coastalWeather=climateAt(day*1440+520);
 if(flag(coastalWeather)==='red')return null;
 const beach=mixes.reduce((best,b)=>Math.abs(person.home.z-b.z)+18*((id+mixes.indexOf(b))%3)<Math.abs(person.home.z-best.z)+18*((id+mixes.indexOf(best))%3)?b:best);
 const site=regionalPlace(beach.id);
 const entrance=beachEntrance(beach),target={x:coastline(entrance.z)-4,z:entrance.z};
 const door={x:site.door[0],z:site.door[1]},corner={x:door.x,z:target.z};
 if(!segmentClear(door,corner)||!segmentClear(corner,target))return null;
 return {site,beach,target,corner,leave:435+id%53,returnAt:955+id%46};
}
export function beachVisitPosition(visit,minute,arrival){
 const {site,beach,target,corner,returnAt}=visit;
 const door={x:site.door[0],z:site.door[1]},walkTime=16;
 const f=Math.min(1,Math.max(0,(minute-arrival)/walkTime));
 const back=Math.min(1,Math.max(0,(returnAt-minute)/walkTime));
 const walk=Math.min(f,back);
 const pos=walk<.3?{x:door.x,z:door.z+(corner.z-door.z)*walk/.3}:{x:corner.x+(target.x-corner.x)*(walk-.3)/.7,z:target.z};
 let status='Dạo bãi biển',moving=walk<1;
 if(walk===1&&returnAt-minute>walkTime){
  const phase=(minute-arrival-walkTime)%110;
  const weather=climateAt(visit.absolute);
  if(flag(weather)!=='red'&&phase<50){
   const depth=1-Math.abs(phase/25-1);
   const movement=moveInWater(pos,(6.9+4*tide(visit.absolute))*depth,0,visit.absolute,weather,(point,dx,dz)=>{
    const next={x:point.x+dx,z:point.z+dz};
    if(!segmentClear(point,next))return 0;
    Object.assign(point,next);return Math.hypot(dx,dz);
   });
   if(waterMode(pos,visit.absolute)==='swim')status='Tắm biển';
   moving=movement>.05;
  }else status=beach.id===BEACHES[1].id?'Câu cá ven bờ':'Nghỉ ven biển';
 }
 return {pos,status,moving,yaw:back<f?-Math.PI/2:Math.PI/2};
}

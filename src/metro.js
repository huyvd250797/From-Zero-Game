import {metroNpcMoney,transferMoney,payObservedWork} from './economic-ledger.js';
import {bindTransitCitizens} from './transit-citizens.js';
import {dispatchStatus} from './metro-dispatch.js';
import {config} from './master-data.js';
const realtime=new WeakSet();
import * as defaultLayout from './metro-layout.js';
import {trackPoint} from './aviation.js';
import {cashChange} from './survival-state.js';
import {regionalRoster,residentEconomy} from './regional-population.js';
import {regionalRoute} from './regional-navigation.js';
import {planRoute} from './navigation.js';
import {inCore,groundHeight} from './regional-world.js';
import {climateAt} from './dynamic-climate.js';


export function createMetroEngine(layout){
const {METRO,RAIL,STATIONS,DEPOT,station,railPose,carPose,blocksFor,fareFor,directionFor,stationWalk}=layout;
const circle=s=>((s%RAIL.length)+RAIL.length)%RAIL.length;
const gap=(s,target)=>circle(target-s);
const slots=Array.isArray(DEPOT.slots)?DEPOT.slots:[0,1,2,3].map(i=>({x:124+i*4,y:10,z:6}));
const depotPath=t=>DEPOT.path?DEPOT.path(t.slot):[slots[t.slot],{x:slots[t.slot].x,y:10,z:10},{x:144,y:10,z:10},railPose(0)];
const METRO_PHASES=['depot','dispatch','running','dwelling','closing','held','returning','maintenance'];
const stopList=STATIONS.map(s=>({station:s.id,dir:1,s:s.platforms[0].stop}))
 .concat([...STATIONS].reverse().map(s=>({station:s.id,dir:-1,s:s.platforms[1].stop})));
const initial=s=>({id:(METRO.id==='M1'?'ALM-':METRO.id+'-ALM-')+String(s+1).padStart(2,'0'),slot:s,phase:'depot',s:0,speed:0,
 target:0,doors:0,until:0,since:0,due:0,reason:null,distance:0,cycles:0,condition:100,
 actual:null,trip:0,manifest:[],returning:false});
function newMetro(at){
 return {version:1,at,second:Math.round(at*60),fleet:slots.map((_,i)=>initial(i)),blocks:{},depotOwner:null,
 nextDeparture:at*60,serial:1,ticket:null,journey:null,npc:null,paid:0,refunds:0,
 completed:0,boarded:0,operatingCost:0,revenue:0,history:[],incident:null};
}
const event=(m,kind,train,note)=>{m.history.unshift({at:m.at,kind,train:train?.id??null,note});m.history.length=Math.min(m.history.length,60);};
const serviceOpen=minute=>minute%1440>=METRO.open&&minute%1440<METRO.close;
function owners(m){
 const map={};
 for(const t of m.fleet){
  if(['depot','maintenance','dispatch','returning'].includes(t.phase))continue;
  for(const b of blocksFor(t.s))if(map[b]&&map[b]!==t.id)throw Error('Conflicting rail block '+b);else map[b]=t.id;
 }
 return map;
}
function reserve(map,t,front){
 const wanted=blocksFor(t.s,front);
 if(wanted.some(b=>map[b]&&map[b]!==t.id))return false;
 for(const b of wanted)map[b]=t.id;
 return true;
}
function setPhase(t,phase,m){t.phase=phase;t.since=m.motion;}
const people=m=>[m,...[m.npc,...(m.npcs||[])].filter(Boolean)];
const riders=m=>people(m).map(p=>p.journey).filter(Boolean);
const personState=(s,owner)=>owner==='player'?s.metro:[s.metro.npc,...(s.metro.npcs||[])].find(n=>n?.id===owner);
function transfer(s,j,stage){
 const m=s.metro;j.stage=stage;j.since=m.second;j.motionSince=m.motion;event(m,'passenger',null,{passengerId:j.owner,stage,trainId:j.trainId,station:stage==='alighting'?j.destination:j.origin});
 if(stage==='exiting'){
  const t=m.fleet.find(t=>t.id===j.trainId);
  if(t)t.manifest=t.manifest.filter(id=>id!==j.owner);
  j.trainId=null;
 }
}
function nextTrain(m,origin,dir){
 return m.fleet.filter(t=>['dwelling','running','closing','held'].includes(t.phase)&&!t.returning)
  .map(t=>{
   const destination=station(origin).platforms.find(p=>p.dir===dir).stop;
   return {train:t,remaining:gap(t.s,destination)};
  }).sort((a,b)=>a.remaining-b.remaining)[0]??null;
}
function metroETA(m,origin,dir){
 const next=m&&nextTrain(m,origin,dir);
 if(!next)return null;
 const t=next.train,stop=stopList[t.target];
 if(t.phase==='dwelling'&&stop.station===origin&&stop.dir===dir)return 0;
 // An estimate, not a departure instruction. A moving estimate includes every scheduled intermediate station and present hold.
 const remaining=next.remaining;
 let dwell=0;
 for(const p of stopList)if(gap(t.s,p.s)<remaining)dwell+=Math.max(20*config.realSecondsPerMinute,METRO.dwell)+3;
 return {trainId:t.id,minutes:(remaining/METRO.maxSpeed+dwell+Math.max(0,(t.until||0)-(m.motion||0)))/config.realSecondsPerMinute,
 estimated:true,clockScaleAssumption:1,held:t.phase==='held',reason:t.reason};
}
function buyMetroTicket(s,origin,destination,owner='player'){
 const m=s.metro,from=station(origin),to=station(destination),person=personState(s,owner);
 if(!m||!from||!to||from===to||!person||person.ticket||m.journey&&owner==='player'||!serviceOpen(m.at))return false;
 if(owner!=='player'&&Math.hypot(person.pos.x-from.entry.x,person.pos.z-from.entry.z)>3)return false;
 if(owner==='player'&&(s.underground?.journey||s.riding||s.transport?.active||s.aviation?.journey||s.maritime?.passenger||
  Math.hypot(s.pos.x-from.entry.x,s.pos.z-from.entry.z)>3))return false;
 const fare=fareFor(origin,destination);
 if(owner==='player'){
  const pay=delta=>cashChange(s,delta,'EXP_TRANSPORT','Metro '+METRO.id+' · '+from.name+' → '+to.name);
  if(s.realEconomy?!transferMoney(s,'PLAYER','TRANSIT',fare,'metro-player:'+METRO.id,m.serial,'TRANSIT_FARE',pay):!pay(-fare))return false;
 }else if(person.cash<fare)return false;
 else {const money=metroNpcMoney(s,owner,-fare,m.serial,false,METRO.id);if(money===false)return false;person.cash=money??person.cash-fare;person.transportSpent=(person.transportSpent||0)+fare;}
 person.ticket={id:(METRO.id==='M1'?'ALM-T':METRO.id+'-ALM-T')+m.serial++,lineId:METRO.id,owner,origin,destination,fare,at:m.at,state:'issued',expires:m.at+1440};
 m.paid+=fare;m.revenue+=fare;
 return true;
}
function enterMetro(s,owner='player'){
 const m=s.metro,person=personState(s,owner),ticket=person?.ticket;
 if(owner==='player'&&(s.riding||s.transport?.active||s.aviation?.journey||s.maritime?.passenger||s.underground?.journey))return false;
 if(!ticket||person.journey||ticket.state!=='issued'||ticket.expires<m.at||!serviceOpen(m.at))return false;
 const from=station(ticket.origin);
 const pos=owner==='player'?s.pos:person.pos;
 if(Math.hypot(pos.x-from.entry.x,pos.z-from.entry.z)>3)return false;
 person.journey={owner,origin:ticket.origin,destination:ticket.destination,dir:directionFor(ticket.origin,ticket.destination),
 stage:'entering',since:m.second,motionSince:m.motion??0,trainId:null,carriage:1,accessOrigin:owner==='player'?{...s.pos}:{...person.pos}};
 ticket.state='entered';
 return true;
}
function refundFare(s,person,ticket,owner){
 const seq=Number(ticket.id.match(/(\d+)$/)?.[1]);
 if(owner==='player'){const pay=d=>cashChange(s,d,'INC_TEMP','Metro · Hoàn vé '+ticket.id);return s.realEconomy?transferMoney(s,'TRANSIT','PLAYER',ticket.fare,'metro-player-refund:'+METRO.id,seq,'TRANSIT_REFUND',pay):pay(ticket.fare);}
 const n=metroNpcMoney(s,owner,ticket.fare,seq,true,METRO.id);if(n===false)return false;person.cash=n??person.cash+ticket.fare;person.transportSpent=Math.max(0,(person.transportSpent||0)-ticket.fare);return true;
}
function refundMetro(s,owner='player'){
 const m=s.metro,person=personState(s,owner),ticket=person?.ticket;
 if(!ticket||person.journey||!['issued','expired'].includes(ticket.state))return false;
 if(!refundFare(s,person,ticket,owner))return false;
 m.refunds+=ticket.fare;person.ticket=null;
 return true;
}
function leaveAtNextStation(s){
 const j=s.metro?.journey,t=j&&s.metro.fleet.find(t=>t.id===j.trainId);
 if(!j||j.stage!=='aboard'||!t)return false;
 j.destination=stopList[t.target].station;
 return true;
}
function trainPose(t,m,fraction=0,index=0){
 if(t.phase==='depot'||t.phase==='maintenance')return {...slots[t.slot],z:slots[t.slot].z-index*(METRO.carLength+METRO.coupler),yaw:0,layer:'rail'};
 if(t.phase==='dispatch'||t.phase==='returning'){
  const path=t.phase==='dispatch'?depotPath(t):depotPath(t).slice().reverse();
  const elapsed=Math.max(0,Math.min(1,((m.motion??0)-t.since)/20));
  const front=trackPoint(path,elapsed);
  // Consist occupies its own depot siding and follows a continuous access curve.
  if(index===0)return {...front,layer:'rail'};
  const distance=index*(METRO.carLength+METRO.coupler);
  const behind=t.phase==='dispatch'?{...slots[t.slot],z:slots[t.slot].z-METRO.length}:railPose(-METRO.length);
  const extended=[behind,...path];
  const length=path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
  const pos=trackPoint(extended,Math.max(0,(METRO.length+elapsed*length-distance)/(METRO.length+length)));
  return {...pos,layer:'rail'};
 }
 return carPose(t,index); // authoritative fixed-step position; render never advances the train
}
function metroPassengerPose(s,owner='player',fraction=0){
 const m=s.metro,person=personState(s,owner),j=person?.journey;
 if(!j)return null;
 const elapsed=Math.max(0,(m.motion??0)-(j.motionSince??m.motion??0));
 if(j.stage==='entering'){
  const walk=stationWalk(station(j.origin),j.dir);
  const start=j.accessOrigin?{...j.accessOrigin,y:walk[0].y,floor:0}:walk[0];
  return {...trackPoint([start,...walk],elapsed/28),layer:'station'};
 }
 if(j.stage==='waiting')return {...station(j.origin).platforms.find(p=>p.dir===j.dir).point,floor:2,layer:'station'};
 if(j.stage==='exiting')return {...trackPoint(stationWalk(station(j.destination),j.dir).slice().reverse(),elapsed/28),layer:'station'};
 const t=m.fleet.find(t=>t.id===j.trainId),p=t&&trainPose(t,m,fraction,j.carriage);
 if(!p)return null;
 const from=station(j.stage==='alighting'?j.destination:j.origin).platforms.find(p=>p.dir===j.dir).point;
 const offset=((j.slot??0)%6-2.5)*.24,along=(Math.floor(((j.slot??0)%24)/6)-1.5)*.58;
 const seat={...p,x:p.x+Math.cos(p.yaw)*offset+Math.sin(p.yaw)*along,z:p.z-Math.sin(p.yaw)*offset+Math.cos(p.yaw)*along,y:p.y+1,floor:3,layer:'rail'};
 if(j.stage==='boarding'||j.stage==='alighting'){
  const a=j.stage==='boarding'?from:seat,b=j.stage==='boarding'?seat:from;
  return {...trackPoint([a,b],elapsed/4),floor:2,layer:'station'};
 }
 return seat;
}
function passengers(s){
 const m=s.metro;
 for(const j of riders(m)){
  const person=personState(s,j.owner),age=(m.motion??0)-(j.motionSince??0);
  if(j.stage==='entering'&&age>=28)transfer(s,j,'waiting');
  const t=m.fleet.find(t=>t.id===j.trainId);
  if(j.stage==='boarding'&&age>=4){transfer(s,j,'aboard');m.boarded++;}
  if(j.stage==='alighting'&&age>=4)transfer(s,j,'exiting');
  if(j.stage==='exiting'&&age>=28){
   person.ticket.state='used';
   if(j.owner==='player'){s.pos={...station(j.destination).entry};person.ticket=null;}
   else {person.pos={...station(j.destination).entry};person.until=m.motion+60;person.stage='at-destination';person.since=m.motion;person.ticket=null;}
   person.journey=null;if(!j.cancelled)m.completed++;else m.cancelled=(m.cancelled||0)+1;
   continue;
  }
  if(j.stage==='waiting'){
   const ready=m.fleet.find(t=>t.phase==='dwelling'&&t.doors===1&&!t.returning&&
    stopList[t.target].station===j.origin&&stopList[t.target].dir===j.dir&&t.manifest.length<METRO.capacity);
   if(ready){
    j.trainId=ready.id;const used=riders(m).filter(j=>j.trainId===ready.id).map(j=>j.slot);j.slot=Array.from({length:METRO.capacity},(_,i)=>i).find(i=>!used.includes(i));j.carriage=Math.floor(j.slot/24);ready.manifest.push(j.owner);
    transfer(s,j,'boarding');ready.until=Math.max(ready.until,m.motion+6);
   }else if(m.at-j.since/60>1440||!serviceOpen(m.at)){
    // Exit on foot through the station, then allow a single refund.
    j.cancelled=true;j.destination=j.origin;transfer(s,j,'exiting');
    refundFare(s,person,person.ticket,j.owner);
    m.refunds+=person.ticket.fare;
   }
  }
  if(j.stage==='aboard'&&t?.phase==='dwelling'&&stopList[t.target].station===j.destination){
   transfer(s,j,'alighting');t.until=Math.max(t.until,m.motion+6);
  }
  if(j.owner==='player'){
   const p=metroPassengerPose(s);
   if(p)s.pos={x:p.x,z:p.z};
  }
 }
}
let npcPlans;
const residentPlan=id=>{const plans=residentPlans();return id?plans?.find(p=>p.person.id===id):plans?.[0];};
function residentPlans(){
 if(npcPlans!==undefined)return npcPlans;
 const route=(a,b)=>inCore(a.x,a.z)&&inCore(b.x,b.z)?planRoute(a,b,'walk')?.path:regionalRoute(a,b,'walk')?.path;
 const point=p=>({x:p.door?.[0]??p.x,z:p.door?.[1]??p.z});
 const candidates=regionalRoster().filter(p=>p.age>=18&&p.id!=='RES_REG_1092'&&p.id!=='RES_REG_1000'&&Number(p.id.split('_').at(-1))%2===(METRO.id==='M1'?0:1)).map(person=>{
  const home=point(person.home),work=point(person.work);
  const nearest=p=>STATIONS.slice().sort((a,b)=>Math.hypot(a.entry.x-p.x,a.entry.z-p.z)-Math.hypot(b.entry.x-p.x,b.entry.z-p.z))[0];
  const from=nearest(home),to=nearest(work);
  return {person,from,to,home,work,cost:Math.hypot(from.entry.x-home.x,from.entry.z-home.z)+Math.hypot(to.entry.x-work.x,to.entry.z-work.z)};
 }).filter(p=>p.from!==p.to).sort((a,b)=>a.cost-b.cost);
 npcPlans=[];
 for(const plan of candidates.slice(0,32)){
  const start=route(plan.home,plan.from.entry),end=route(plan.to.entry,plan.work);
  if(!start||!end)continue;
  const onGround=p=>({...p,y:groundHeight(p.x,p.z)});
  npcPlans.push({...plan,out:[plan.home,...start].map(onGround),last:[plan.to.entry,...end].map(onGround)});
  if(npcPlans.length>=4)break;
 }
 return npcPlans;
}
const metroCitizen=()=>residentPlan()?.person??null;
const pathMinutes=path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.z-path[i].z),0)/1.4/60;
function npcTick(s){
 const m=s.metro,plans=residentPlans();
 if(!plans?.length)return;
 m.npcs??=[];
 for(const plan of plans){
 const day=Math.floor(m.at/1440);
 if(![m.npc,...m.npcs].some(n=>n?.id===plan.person.id)&&m.at%1440>=400&&m.at%1440<500){
  const added={id:plan.person.id,cash:plan.person.cash,transportSpent:0,stage:'from-home',since:m.motion,
   day,homeId:plan.person.home.id,workId:plan.person.work.id,pos:{...plan.home},ticket:null,journey:null,returning:false,until:0};
  if(!m.npc)m.npc=added;else m.npcs.push(added);
 }
 const n=[m.npc,...m.npcs].find(n=>n?.id===plan.person.id);
 if(!n)continue;
 n.cash=metroNpcMoney(s,n.id)??Math.max(0,residentEconomy(plan.person,m.at).cash-(n.transportSpent||0));
 if(n.journey)continue;
 const set=stage=>{n.stage=stage;n.since=m.motion;event(m,'npc-stage',null,{npcId:n.id,stage,origin:plan.person.home.id,destination:plan.person.work.id});};
 if(n.stage==='from-home'){
  n.pos=trackPoint(plan.out,(m.motion-n.since)/(pathMinutes(plan.out)*60));
  if(m.motion-n.since>=pathMinutes(plan.out)*60)set('buying');
 }
 if(n.stage==='buying'){
  const a=n.returning?plan.to:plan.from,b=n.returning?plan.from:plan.to;
  if(buyMetroTicket(s,a.id,b.id,n.id))enterMetro(s,n.id);
  else if(!serviceOpen(m.at)||n.cash<fareFor(a.id,b.id)){
   const result=inCore(n.pos.x,n.pos.z)&&inCore(plan.home.x,plan.home.z)?planRoute(n.pos,plan.home,'walk'):regionalRoute(n.pos,plan.home,'walk');
   if(result?.path){n.fallbackPath=[{...n.pos},...result.path].map(p=>({...p,y:groundHeight(p.x,p.z)}));set('walking-home');}
  }
 }
 if(n.stage==='at-destination'){
  const path=n.returning?[...plan.out].reverse():plan.last;
  n.pos=trackPoint(path,(m.motion-n.since)/Math.max(1,pathMinutes(path)*60));
  if(m.motion-n.since>=pathMinutes(path)*60){if(n.returning)set('home');else {set('working');n.until=m.at+300;}}
 }
 if(n.stage==='working'&&m.at>=n.until){
  payObservedWork(s,plan.person,n,METRO.id);
  set('to-station');n.returning=true;
 }
 if(n.stage==='to-station'){
  const p=plan.last.slice().reverse();
  n.pos=trackPoint(p,(m.motion-n.since)/Math.max(1,pathMinutes(p)*60));
  if(m.motion-n.since>=pathMinutes(p)*60)set('buying');
 }
 if(n.stage==='walking-home'){
  const duration=Math.max(1,pathMinutes(n.fallbackPath)*60);
  n.pos=trackPoint(n.fallbackPath,(m.motion-n.since)/duration);
  if(m.motion-n.since>=duration){n.pos={...plan.home};n.fallbackPath=null;set('home');}
 }
 if(n.stage==='home'&&day>n.day&&m.at%1440>=400&&m.at%1440<500){
  n.day=day;n.returning=false;n.pos={...plan.home};set('from-home');
 }
}
}
function metroResident(s,fraction=0,id=s.metro?.npc?.id){
 const n=[s.metro?.npc,...(s.metro?.npcs||[])].find(n=>n?.id===id),plan=n&&residentPlan(n.id);
 if(!plan||!n||n.stage==='home'||n.stage==='working')return null;
 const pose=metroPassengerPose(s,n.id,fraction)||n.pos;
 const npc={...plan.person,color:plan.person.color};
 return {id:n.id,npc,pos:pose,yaw:pose.yaw||0,moving:!['waiting','aboard'].includes(n.journey?.stage),
 status:n.journey?({waiting:'Chờ Metro',aboard:'Đi Metro '+METRO.id,entering:'Lên sân ga',boarding:'Lên tàu',alighting:'Xuống tàu',exiting:'Ra ga'}[n.journey.stage]):'Hành trình Metro',
 mode:n.journey?.stage==='aboard'?'sit':'walk',phase:0,ambient:true,metro:true};
}
function metroResidents(s,fraction=0){return [s.metro?.npc,...(s.metro?.npcs||[])].filter(Boolean).map(n=>metroResident(s,fraction,n.id)).filter(Boolean);}
function tickSecond(s,weather,dt){
 const m=s.metro,second=m.motion,minute=m.at;
 const open=serviceOpen(minute)&&!weather;
 const blocks=owners(m);
 m.at=minute;
 for(const t of m.fleet){
  t.reason=null;
  if(t.phase==='maintenance'&&second>=t.until){t.condition=100;setPhase(t,'depot',m);}
  if(t.phase==='depot'&&open&&minute>=m.nextDeparture&&!m.depotOwner&&reserve(blocks,t,12)){
   m.depotOwner=t.id;setPhase(t,'dispatch',m);m.nextDeparture=minute+90;t.returning=false;
   t.trip++;t.serviceActive=true;event(m,'dispatch',t,'Xuất depot');
  }
  if(t.phase==='dispatch'&&second-t.since>=20){
   if(reserve(blocks,t,12)){t.s=0;t.target=0;setPhase(t,'running',m);m.depotOwner=null;}
   else t.reason='Chờ nhập tuyến';
  }
  if(t.phase==='returning'&&second-t.since>=20){
   m.depotOwner=null;setPhase(t,'maintenance',m);t.until=second+90;t.condition=100;
   m.operatingCost+=12000;event(m,'maintenance',t,'Về depot và bảo dưỡng');
  }
  if(['depot','dispatch','returning','maintenance'].includes(t.phase))continue;
  if(!open)t.returning=true;
  if(t.phase==='dwelling'){
   const transitioning=riders(m).some(j=>j.trainId===t.id&&['boarding','alighting'].includes(j.stage));
   const policy=dispatchStatus(t,riders(m),minute,METRO.seatCapacity);
   if(second>=t.until&&!transitioning&&policy.eligible&&!m.incident){t.doors=0;setPhase(t,'closing',m);t.until=second+3;}else t.reason=m.incident?'SAFETY_HOLD':transitioning?'PASSENGER_TRANSITION':policy.reason;
   continue;
  }
  if(t.phase==='closing'){
   if(second<t.until)continue;
   const policy=dispatchStatus(t,riders(m),minute,METRO.seatCapacity);
   const next=(t.target+1)%stopList.length;
   const marker=stopList[t.target].s,markerGap=Math.min(gap(t.s,marker),gap(marker,t.s));
   if(!policy.eligible||t.trip<1||markerGap>.1||t.speed!==0||m.incident||!reserve(blocks,t,METRO.length+3)){t.doors=1;setPhase(t,'dwelling',m);t.reason=!policy.eligible?'WAIT_DEMAND':'SAFETY_HOLD';continue;}
   const departureId=t.id+':'+t.trip+':'+t.visit;
   if(t.departureId!==departureId){event(m,'departure',t,{id:departureId,tripId:t.trip,station:stopList[t.target].station,...policy});t.departureId=departureId;}
   t.target=next;setPhase(t,'running',m);
  }
  const destination=stopList[t.target];
  const dist=gap(t.s,destination.s);
  const canReturn=t.returning&&t.manifest.length===0;
  const toDepot=gap(t.s,0);
  const remaining=canReturn&&toDepot<dist?toDepot:dist;
  const braking=t.speed*t.speed/(2*METRO.acceleration)+METRO.length+3;
  const incident=m.incident&&m.incident.until>minute;
  const allowed=!incident&&reserve(blocks,t,braking);
  const a=railPose(t.s),b=railPose(t.s+3),curvature=Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)))/3;
  const segmentLimit=Math.min(METRO.maxSpeed,curvature>.001?Math.sqrt(.22/curvature):METRO.maxSpeed,Math.abs(a.pitch||0)>.07?1.2:METRO.maxSpeed);
  const speedTarget=allowed?Math.min(segmentLimit,Math.sqrt(Math.max(0,2*METRO.acceleration*remaining))):0;
  const previous=t.speed;
  t.speed=Math.max(0,Math.min(previous+METRO.acceleration*dt,Math.max(previous-METRO.acceleration*dt,speedTarget)));
  if(!allowed){t.reason=incident?'Dịch vụ tạm giữ':'Block phía trước có tàu';t.phase='held';}else t.phase='running';
  const step=Math.min(remaining,(t.speed+previous)/2*dt);
  if(!reserve(blocks,t,step+1)){t.speed=0;continue;}
  t.s=circle(t.s+step);t.distance+=step;t.condition=Math.max(0,t.condition-step*.00002);
  if(step>=remaining-.001){
   t.speed=0;
   if(canReturn&&toDepot<dist&&!m.depotOwner){m.depotOwner=t.id;setPhase(t,'returning',m);event(m,'return',t,'Rời tuyến về depot');}
   else {t.s=circle(destination.s);setPhase(t,'dwelling',m);t.doors=1;t.until=second+METRO.dwell;t.actual=minute;t.waitStartedAt=minute;t.visit=(t.visit||0)+1;
    if(t.target===0)t.cycles++;event(m,'arrival',t,station(destination.station).name);}
  }
 }
 passengers(s);
 npcTick(s);
 m.blocks=owners(m);
 for(const t of m.fleet)if(['running','held'].includes(t.phase))reserve(m.blocks,t,t.speed*t.speed/(2*METRO.acceleration)+3);
 if(m.incident&&m.incident.until<=minute){event(m,'recovered',null,m.incident.reason);m.incident=null;}
}
function setMetroRealtime(s,enabled=true){if(s.metro){if(enabled)realtime.add(s.metro);else realtime.delete(s.metro);}}
function metroTick(s,minute=s.minutes,physicalSeconds){
 const m=s.metro;if(!m)return;
 if(realtime.has(m)&&physicalSeconds===undefined)return;
 if(!Number.isFinite(minute)||minute<s.minutes||minute>=s.minutes+1||minute<m.at)return;
 // Optional compatible extension, no global save schema change. Older timer cannot be inferred: start safely at load.
 if(!Number.isFinite(m.motion)){
  const oldSecond=m.at*60;
  m.motion=0;m.accumulator=0;m.nextDeparture=Math.max(m.at,m.nextDeparture/60);
  for(const t of m.fleet){
   t.speed=Math.min(t.speed,METRO.maxSpeed);t.since=-Math.max(0,oldSecond-t.since);t.until=Math.max(0,t.until-oldSecond);t.visit=t.visit||0;
   if(t.phase==='dwelling'||t.phase==='closing')t.waitStartedAt=Number.isFinite(t.actual)&&t.actual<=m.at?t.actual:m.at;
  }
  for(const j of riders(m))j.motionSince=-Math.max(0,oldSecond-j.since);
  for(const n of [m.npc,...(m.npcs||[])].filter(Boolean)){n.since=-Math.max(0,oldSecond-n.since);n.until=m.at+Math.max(0,(n.until-oldSecond)/60);}
 }
 const delta=minute-m.at;
 const duration=physicalSeconds===undefined?delta*config.realSecondsPerMinute:physicalSeconds;
 if(!Number.isFinite(duration)||duration<0||duration>2)return;
 const start=m.at,step=1/60,total=m.accumulator+duration,count=Math.floor((total+1e-9)/step);
 m.accumulator=Math.max(0,total-count*step);
 for(let i=0;i<count;i++){
  m.motion+=step;m.at=start+delta*(i+1)/count;m.second=Math.floor(m.at*60+1e-7);
  tickSecond(s,climateAt(m.at).storm>.7,step);
 }
 m.at=minute;m.second=Math.floor(minute*60+1e-7);
 bindTransitCitizens(s);
 if(m.ticket?.state==='issued'&&m.ticket.expires<m.at)m.ticket.state='expired';
}
function holdMetro(s,minutes=5){
 if(!s.metro||s.metro.incident||!Number.isFinite(minutes)||minutes<1||minutes>15)return false;
 s.metro.incident={until:s.minutes+minutes,reason:'Kiểm tra kỹ thuật mô phỏng'};
 return true;
}
function metroIssues(m){
 if(!m)return [];
 const result=[],ids=new Set(),occupied={};
 for(const t of m.fleet){
  if(t.waitStartedAt!==undefined&&(!Number.isFinite(t.waitStartedAt)||t.waitStartedAt>m.at))result.push('stop-timer:'+t.id);
  const seats=riders(m).filter(j=>j.trainId===t.id&&j.slot!==undefined).map(j=>j.slot);if(new Set(seats).size!==seats.length||seats.some(i=>!Number.isInteger(i)||i<0||i>=METRO.capacity))result.push('slot:'+t.id);
  if(ids.has(t.id))result.push('duplicate-train');ids.add(t.id);
  if(t.manifest.length>METRO.capacity||new Set(t.manifest).size!==t.manifest.length)result.push('capacity:'+t.id);
  if(!METRO_PHASES.includes(t.phase)||!Number.isFinite(t.s)||t.s<0||t.s>=RAIL.length||t.speed<0||t.speed>(m.motion===undefined?2.8:METRO.maxSpeed)+.001)result.push('train-state:'+t.id);
  if(t.doors&&t.phase!=='dwelling')result.push('moving-open-door:'+t.id);
  if(!['depot','maintenance','dispatch','returning'].includes(t.phase))for(const b of blocksFor(t.s)){
   if(occupied[b]&&occupied[b]!==t.id)result.push('block:'+b);occupied[b]=t.id;
  }
 }
 const riderIds=riders(m).map(j=>j.owner);if(new Set(riderIds).size!==riderIds.length)result.push('duplicate-journey-owner');
 const passengerIds=m.fleet.flatMap(t=>t.manifest);
 if(new Set(passengerIds).size!==passengerIds.length)result.push('duplicate-passenger');
 for(const id of passengerIds)if(!riders(m).some(j=>j.owner===id))result.push('orphan-passenger');
 for(const [b,owner] of Object.entries(occupied))if(m.blocks[b]&&m.blocks[b]!==owner)result.push('reservation:'+b);
 for(const owner of Object.values(m.blocks))if(!ids.has(owner))result.push('block-owner');
 for(const j of riders(m)){
  if(!station(j.origin)||!station(j.destination))result.push('passenger-station');
  if(j.trainId&&!m.fleet.find(t=>t.id===j.trainId&&t.manifest.includes(j.owner)))result.push('passenger-reference');
 }
 return [...new Set(result)];
}
function validMetro(s){
 const m=s.metro;
 if(m===undefined)return true;
 if(!m||m.version!==1||!Array.isArray(m.fleet)||m.fleet.length!==4||!Array.isArray(m.history)||m.history.length>60||
 !Number.isFinite(m.at)||m.at>=s.minutes+1||!Number.isSafeInteger(m.second)||m.second<0||m.second>=(s.minutes+1)*60||
 !Number.isSafeInteger(m.serial)||m.serial<1||!m.blocks||typeof m.blocks!=='object')return false;
 if(m.motion!==undefined&&(!Number.isFinite(m.motion)||m.motion<0||!Number.isFinite(m.accumulator)||m.accumulator<0||m.accumulator>=1/60+.000001))return false;
 if(m.npcs&&(!Array.isArray(m.npcs)||m.npcs.length>8||new Set([m.npc?.id,...m.npcs.map(n=>n.id)]).size!==m.npcs.length+1))return false;
 for(const key of ['paid','refunds','completed','boarded','operatingCost','revenue'])if(!Number.isSafeInteger(m[key])||m[key]<0)return false;
 if(m.npc&&(!regionalRoster().some(p=>p.id===m.npc.id)||!Number.isFinite(m.npc.cash)||m.npc.cash<0||
  !Number.isSafeInteger(m.npc.transportSpent||0)||!m.npc.pos||![m.npc.pos.x,m.npc.pos.z].every(Number.isFinite)||
  !['from-home','buying','at-destination','working','to-station','home','walking-home'].includes(m.npc.stage)))return false;
 const names=slots.map((_,i)=>(METRO.id==='M1'?'ALM-':METRO.id+'-ALM-')+String(i+1).padStart(2,'0'));
 if(m.fleet.some((t,i)=>!t||t.id!==names[i]||t.slot!==i||!Array.isArray(t.manifest)||
  !Number.isInteger(t.target)||t.target<0||t.target>=stopList.length||![t.speed,t.s,t.until,t.since,t.distance,t.condition,t.trip].every(Number.isFinite)))return false;
 for(const p of people(m)){
  if(p!==m&&(!regionalRoster().some(n=>n.id===p.id)||!p.pos||![p.pos.x,p.pos.z,p.cash,p.since].every(Number.isFinite)||p.cash<0||!Number.isSafeInteger(p.transportSpent||0)||(p.transportSpent||0)<0||!['from-home','buying','at-destination','working','to-station','home','walking-home'].includes(p.stage)))return false;
  const owner=p===m?'player':p.id;
  if(p.journey&&p.journey.owner!==owner||p.ticket&&p.ticket.owner!==owner)return false;
  if(p.ticket?.lineId!==undefined&&p.ticket.lineId!==METRO.id)return false;
  if(p.ticket&&(!station(p.ticket.origin)||!station(p.ticket.destination)||!Number.isSafeInteger(p.ticket.fare)||p.ticket.fare<0||
   !['issued','entered','expired'].includes(p.ticket.state)))return false;
  if(p.journey&&(!['entering','waiting','boarding','aboard','alighting','exiting'].includes(p.journey.stage)||
   !Number.isSafeInteger(p.journey.since)||p.journey.since>m.second||
   !['player',m.npc?.id,...(m.npcs||[]).map(n=>n.id)].includes(p.journey.owner)||
   p.journey.accessOrigin&&![p.journey.accessOrigin.x,p.journey.accessOrigin.z].every(Number.isFinite)||!station(p.journey.origin)||!station(p.journey.destination)||![1,-1].includes(p.journey.dir)))return false;
 }
 return metroIssues(m).length===0;
}
const metroPositionValid=s=>!!s.metro?.journey&&!!metroPassengerPose(s);
function metroReport(m){
 if(!m)return null;
 return {route:METRO.id,clock:{source:'world-game-minute',physicalSeconds:m.motion??0,stepSeconds:1/60,liveClockIndependent:true},citizens:people(m).filter(p=>p!==m).map(p=>({id:p.id,stage:p.journey?.stage||p.stage,trainId:p.journey?.trainId??null,ticketId:p.ticket?.id??null,homeId:p.homeId,workId:p.workId,transportSpent:p.transportSpent})),history:m.history,stations:STATIONS.length,trains:m.fleet.length,at:m.at,
 states:Object.fromEntries(METRO_PHASES.map(phase=>[phase,m.fleet.filter(t=>t.phase===phase).length])),
 blocks:{...m.blocks},waiting:riders(m).filter(j=>j.stage==='waiting').length,
 passengers:m.fleet.reduce((sum,t)=>sum+t.manifest.length,0),paid:m.paid,refunds:m.refunds,
 completed:m.completed,revenue:m.revenue,netRevenue:m.paid-m.refunds,cost:m.operatingCost,incident:m.incident,
 fleet:m.fleet.map(t=>({id:t.id,phase:t.phase,s:t.s,speed:t.speed,next:stopList[t.target].station,
 direction:stopList[t.target].dir,passengers:t.manifest.length,dispatch:dispatchStatus(t,riders(m),m.at,METRO.seatCapacity),speedKmh:t.speed/METRO.worldUnitsPerMeter*3.6,condition:t.condition,reason:t.reason})),
 issues:metroIssues(m)};
}

return {METRO_PHASES,newMetro,metroETA,buyMetroTicket,enterMetro,refundMetro,leaveAtNextStation,trainPose,metroPassengerPose,metroCitizen,metroResident,metroResidents,metroTick,setMetroRealtime,holdMetro,metroIssues,validMetro,metroPositionValid,metroReport};
}
export const {METRO_PHASES,newMetro,metroETA,buyMetroTicket,enterMetro,refundMetro,leaveAtNextStation,trainPose,metroPassengerPose,metroCitizen,metroResident,metroResidents,metroTick,setMetroRealtime,holdMetro,metroIssues,validMetro,metroPositionValid,metroReport}=createMetroEngine(defaultLayout);

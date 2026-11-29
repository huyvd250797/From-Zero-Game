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
function setPhase(t,phase,m){t.phase=phase;t.since=m.second;}
const riders=m=>[m.journey,m.npc?.journey].filter(Boolean);
const personState=(s,owner)=>owner==='player'?s.metro:s.metro.npc;
function transfer(s,j,stage){
 const m=s.metro;j.stage=stage;j.since=m.second;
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
 // A moving estimate includes every scheduled intermediate station and present hold.
 const remaining=next.remaining;
 let dwell=0;
 for(const p of stopList)if(gap(t.s,p.s)<remaining)dwell+=METRO.dwell+4;
 return {trainId:t.id,minutes:(remaining/METRO.maxSpeed+dwell+Math.max(0,t.until-m.second))/60,
 held:t.phase==='held',reason:t.reason};
}
function buyMetroTicket(s,origin,destination,owner='player'){
 const m=s.metro,from=station(origin),to=station(destination),person=personState(s,owner);
 if(!m||!from||!to||from===to||!person||person.ticket||m.journey&&owner==='player'||!serviceOpen(m.at))return false;
 if(owner!=='player'&&Math.hypot(person.pos.x-from.entry.x,person.pos.z-from.entry.z)>3)return false;
 if(owner==='player'&&(s.riding||s.transport?.active||s.aviation?.journey||s.maritime?.passenger||
  Math.hypot(s.pos.x-from.entry.x,s.pos.z-from.entry.z)>3))return false;
 const fare=fareFor(origin,destination);
 if(owner==='player'){
  if(!cashChange(s,-fare,'EXP_TRANSPORT','Metro M1 · '+from.name+' → '+to.name))return false;
 }else if(person.cash<fare)return false;
 else {person.cash-=fare;person.transportSpent=(person.transportSpent||0)+fare;}
 person.ticket={id:'ALM-T'+m.serial++,owner,origin,destination,fare,at:m.at,state:'issued',expires:m.at+180};
 m.paid+=fare;m.revenue+=fare;
 return true;
}
function enterMetro(s,owner='player'){
 const m=s.metro,person=personState(s,owner),ticket=person?.ticket;
 if(!ticket||person.journey||ticket.state!=='issued'||ticket.expires<m.at||!serviceOpen(m.at))return false;
 const from=station(ticket.origin);
 const pos=owner==='player'?s.pos:person.pos;
 if(Math.hypot(pos.x-from.entry.x,pos.z-from.entry.z)>3)return false;
 person.journey={owner,origin:ticket.origin,destination:ticket.destination,dir:directionFor(ticket.origin,ticket.destination),
 stage:'entering',since:m.second,trainId:null,carriage:1,accessOrigin:owner==='player'?{...s.pos}:{...person.pos}};
 ticket.state='entered';
 return true;
}
function refundMetro(s,owner='player'){
 const m=s.metro,person=personState(s,owner),ticket=person?.ticket;
 if(!ticket||person.journey||!['issued','expired'].includes(ticket.state))return false;
 if(owner==='player'&&!cashChange(s,ticket.fare,'INC_TEMP','Metro · Hoàn vé '+ticket.id))return false;
 if(owner!=='player'){person.cash+=ticket.fare;person.transportSpent=Math.max(0,(person.transportSpent||0)-ticket.fare);}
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
 if(t.phase==='depot'||t.phase==='maintenance')return {...slots[t.slot],z:6-index*(METRO.carLength+METRO.coupler),yaw:0,layer:'rail'};
 if(t.phase==='dispatch'||t.phase==='returning'){
  const path=t.phase==='dispatch'?depotPath(t):depotPath(t).slice().reverse();
  const elapsed=Math.max(0,Math.min(1,(m.at*60-t.since)/20));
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
 return carPose({...t,s:t.s+Math.min(gap(t.s,stopList[t.target].s),Math.max(0,m.at*60-m.second)*t.speed)},index);
}
function metroPassengerPose(s,owner='player',fraction=0){
 const m=s.metro,person=personState(s,owner),j=person?.journey;
 if(!j)return null;
 const elapsed=m.at*60-j.since;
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
 const seat={...p,y:p.y+1,floor:3,layer:'rail'};
 if(j.stage==='boarding'||j.stage==='alighting'){
  const a=j.stage==='boarding'?from:seat,b=j.stage==='boarding'?seat:from;
  return {...trackPoint([a,b],elapsed/4),floor:2,layer:'station'};
 }
 return seat;
}
function passengers(s){
 const m=s.metro;
 for(const j of riders(m)){
  const person=personState(s,j.owner),age=m.second-j.since;
  if(j.stage==='entering'&&age>=28)transfer(s,j,'waiting');
  const t=m.fleet.find(t=>t.id===j.trainId);
  if(j.stage==='boarding'&&age>=4)transfer(s,j,'aboard');
  if(j.stage==='alighting'&&age>=4)transfer(s,j,'exiting');
  if(j.stage==='exiting'&&age>=28){
   person.ticket.state='used';
   if(j.owner==='player'){s.pos={...station(j.destination).entry};person.ticket=null;}
   else {person.pos={...station(j.destination).entry};person.until=m.second+60;person.stage='at-destination';person.since=m.second;person.ticket=null;}
   person.journey=null;m.completed++;
   continue;
  }
  if(j.stage==='waiting'){
   const ready=m.fleet.find(t=>t.phase==='dwelling'&&t.doors===1&&!t.returning&&
    stopList[t.target].station===j.origin&&stopList[t.target].dir===j.dir&&t.until-m.second>=5&&t.manifest.length<METRO.capacity);
   if(ready){
    j.trainId=ready.id;ready.manifest.push(j.owner);m.boarded++;
    transfer(s,j,'boarding');ready.until=Math.max(ready.until,m.second+6);
   }else if(m.second-j.since>1200||!serviceOpen(m.at)){
    // Exit on foot through the station, then allow a single refund.
    j.destination=j.origin;transfer(s,j,'exiting');
    if(j.owner==='player')cashChange(s,person.ticket.fare,'INC_TEMP','Metro · Dừng dịch vụ');
    else {person.cash+=person.ticket.fare;person.transportSpent=Math.max(0,(person.transportSpent||0)-person.ticket.fare);}
    m.refunds+=person.ticket.fare;
   }
  }
  if(j.stage==='aboard'&&t?.phase==='dwelling'&&stopList[t.target].station===j.destination){
   transfer(s,j,'alighting');t.until=Math.max(t.until,m.second+6);
  }
  if(j.owner==='player'){
   const p=metroPassengerPose(s);
   if(p)s.pos={x:p.x,z:p.z};
  }
 }
}
let npcPlan;
function residentPlan(){
 if(METRO.id!=='M1')return null;
 if(npcPlan!==undefined)return npcPlan;
 const route=(a,b)=>inCore(a.x,a.z)&&inCore(b.x,b.z)?planRoute(a,b,'walk')?.path:regionalRoute(a,b,'walk')?.path;
 const point=p=>({x:p.door?.[0]??p.x,z:p.door?.[1]??p.z});
 const candidates=regionalRoster().filter(p=>p.age>=18&&p.id!=='RES_REG_1092').map(person=>{
  const home=point(person.home),work=point(person.work);
  const nearest=p=>STATIONS.slice().sort((a,b)=>Math.hypot(a.entry.x-p.x,a.entry.z-p.z)-Math.hypot(b.entry.x-p.x,b.entry.z-p.z))[0];
  const from=nearest(home),to=nearest(work);
  return {person,from,to,home,work,cost:Math.hypot(from.entry.x-home.x,from.entry.z-home.z)+Math.hypot(to.entry.x-work.x,to.entry.z-work.z)};
 }).filter(p=>p.from!==p.to).sort((a,b)=>a.cost-b.cost);
 for(const plan of candidates.slice(0,20)){
  const start=route(plan.home,plan.from.entry),end=route(plan.to.entry,plan.work);
  if(!start||!end)continue;
  const onGround=p=>({...p,y:groundHeight(p.x,p.z)});
  return npcPlan={...plan,out:[plan.home,...start].map(onGround),last:[plan.to.entry,...end].map(onGround)};
 }
 return npcPlan=null;
}
const metroCitizen=()=>residentPlan()?.person??null;
const pathMinutes=path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.z-path[i].z),0)/1.4/60;
function npcTick(s){
 const m=s.metro,plan=residentPlan();
 if(!plan)return;
 const day=Math.floor(m.at/1440);
 if(!m.npc&&m.at%1440>=400&&m.at%1440<420){
  m.npc={id:plan.person.id,cash:plan.person.cash,transportSpent:0,stage:'from-home',since:m.second,
   day,pos:{...plan.home},ticket:null,journey:null,returning:false,until:0};
 }
 const n=m.npc;
 if(!n)return;
 n.cash=Math.max(0,residentEconomy(plan.person,m.at).cash-(n.transportSpent||0));
 if(n.journey)return;
 const set=stage=>{n.stage=stage;n.since=m.second;};
 if(n.stage==='from-home'){
  n.pos=trackPoint(plan.out,(m.second-n.since)/(pathMinutes(plan.out)*60));
  if(m.second-n.since>=pathMinutes(plan.out)*60)set('buying');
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
  n.pos=trackPoint(path,(m.second-n.since)/Math.max(1,pathMinutes(path)*60));
  if(m.second-n.since>=pathMinutes(path)*60){if(n.returning)set('home');else {set('working');n.until=m.second+300;}}
 }
 if(n.stage==='working'&&m.second>=n.until){
  set('to-station');n.returning=true;
 }
 if(n.stage==='to-station'){
  const p=plan.last.slice().reverse();
  n.pos=trackPoint(p,(m.second-n.since)/Math.max(1,pathMinutes(p)*60));
  if(m.second-n.since>=pathMinutes(p)*60)set('buying');
 }
 if(n.stage==='walking-home'){
  const duration=Math.max(1,pathMinutes(n.fallbackPath)*60);
  n.pos=trackPoint(n.fallbackPath,(m.second-n.since)/duration);
  if(m.second-n.since>=duration){n.pos={...plan.home};n.fallbackPath=null;set('home');}
 }
 if(n.stage==='home'&&day>n.day&&m.at%1440>=400&&m.at%1440<420){
  n.day=day;n.returning=false;n.pos={...plan.home};set('from-home');
 }
}
function metroResident(s,fraction=0){
 const n=s.metro?.npc,plan=n&&residentPlan();
 if(!plan||!n||n.stage==='home'||n.stage==='working')return null;
 const pose=metroPassengerPose(s,n.id,fraction)||n.pos;
 const npc={...plan.person,color:plan.person.color};
 return {id:n.id,npc,pos:pose,yaw:pose.yaw||0,moving:!['waiting','aboard'].includes(n.journey?.stage),
 status:n.journey?({waiting:'Chờ Metro',aboard:'Đi Metro M1',entering:'Lên sân ga',boarding:'Lên tàu',alighting:'Xuống tàu',exiting:'Ra ga'}[n.journey.stage]):'Hành trình Metro',
 mode:n.journey?.stage==='aboard'?'sit':'walk',phase:0,ambient:true,metro:true};
}
function tickSecond(s,weather){
 const m=s.metro,second=m.second,minute=second/60;
 const open=serviceOpen(minute)&&!weather;
 const blocks=owners(m);
 m.at=minute;
 for(const t of m.fleet){
  t.reason=null;
  if(t.phase==='maintenance'&&second>=t.until){t.condition=100;setPhase(t,'depot',m);}
  if(t.phase==='depot'&&open&&second>=m.nextDeparture&&!m.depotOwner&&reserve(blocks,t,12)){
   m.depotOwner=t.id;setPhase(t,'dispatch',m);m.nextDeparture=second+180;t.returning=false;
   t.trip++;event(m,'dispatch',t,'Xuất depot');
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
   if(second>=t.until&&!transitioning){t.doors=0;setPhase(t,'closing',m);t.until=second+3;}
   continue;
  }
  if(t.phase==='closing'){
   if(second<t.until)continue;
   t.target=(t.target+1)%stopList.length;setPhase(t,'running',m);
  }
  const destination=stopList[t.target];
  const dist=gap(t.s,destination.s);
  const canReturn=t.returning&&t.manifest.length===0;
  const toDepot=gap(t.s,0);
  const remaining=canReturn&&toDepot<dist?toDepot:dist;
  const braking=t.speed*t.speed/(2*METRO.acceleration)+METRO.length+3;
  const incident=m.incident&&m.incident.until>minute;
  const allowed=!incident&&reserve(blocks,t,braking);
  const speedTarget=allowed?Math.min(METRO.maxSpeed,Math.sqrt(Math.max(0,2*METRO.acceleration*(remaining-.04)))):0;
  const previous=t.speed;
  t.speed=Math.max(0,Math.min(previous+METRO.acceleration,Math.max(previous-METRO.acceleration,speedTarget)));
  if(!allowed){t.reason=incident?'Dịch vụ tạm giữ':'Block phía trước có tàu';t.phase='held';}else t.phase='running';
  const step=Math.min(remaining,(t.speed+previous)/2);
  if(!reserve(blocks,t,step+1)){t.speed=0;continue;}
  t.s=circle(t.s+step);t.distance+=step;t.condition=Math.max(0,t.condition-step*.00002);
  if(step>=remaining-.001){
   t.speed=0;
   if(canReturn&&toDepot<dist&&!m.depotOwner){m.depotOwner=t.id;setPhase(t,'returning',m);event(m,'return',t,'Rời tuyến về depot');}
   else {t.s=circle(destination.s);setPhase(t,'dwelling',m);t.doors=1;t.until=second+METRO.dwell;t.actual=minute;
    if(t.target===0)t.cycles++;event(m,'arrival',t,station(destination.station).name);}
  }
 }
 passengers(s);
 npcTick(s);
 m.blocks=owners(m);
 for(const t of m.fleet)if(['running','held'].includes(t.phase))reserve(m.blocks,t,t.speed*t.speed/(2*METRO.acceleration)+3);
 if(m.incident&&m.incident.until<=minute){event(m,'recovered',null,m.incident.reason);m.incident=null;}
}
function metroTick(s,minute=s.minutes){
 const m=s.metro;
 if(!m)return;
 if(!Number.isFinite(minute)||minute<s.minutes||minute>=s.minutes+1||minute<m.at)return;
 const end=Math.floor(minute*60);
 if(m.second===0)m.second=Math.round(m.at*60);
 const weather=climateAt(s.minutes).storm>.7;
 while(m.second<end){m.second++;tickSecond(s,weather);}
 m.at=minute;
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
  if(ids.has(t.id))result.push('duplicate-train');ids.add(t.id);
  if(t.manifest.length>METRO.capacity||new Set(t.manifest).size!==t.manifest.length)result.push('capacity:'+t.id);
  if(!METRO_PHASES.includes(t.phase)||!Number.isFinite(t.s)||t.s<0||t.s>=RAIL.length||t.speed<0||t.speed>METRO.maxSpeed+.001)result.push('train-state:'+t.id);
  if(t.doors&&t.phase!=='dwelling')result.push('moving-open-door:'+t.id);
  if(!['depot','maintenance','dispatch','returning'].includes(t.phase))for(const b of blocksFor(t.s)){
   if(occupied[b]&&occupied[b]!==t.id)result.push('block:'+b);occupied[b]=t.id;
  }
 }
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
 for(const key of ['paid','refunds','completed','boarded','operatingCost','revenue'])if(!Number.isSafeInteger(m[key])||m[key]<0)return false;
 if(m.npc&&(!regionalRoster().some(p=>p.id===m.npc.id)||!Number.isFinite(m.npc.cash)||m.npc.cash<0||
  !Number.isSafeInteger(m.npc.transportSpent||0)||!m.npc.pos||![m.npc.pos.x,m.npc.pos.z].every(Number.isFinite)||
  !['from-home','buying','at-destination','working','to-station','home','walking-home'].includes(m.npc.stage)))return false;
 const names=slots.map((_,i)=>(METRO.id==='M1'?'ALM-':METRO.id+'-ALM-')+String(i+1).padStart(2,'0'));
 if(m.fleet.some((t,i)=>!t||t.id!==names[i]||t.slot!==i||!Array.isArray(t.manifest)||
  !Number.isInteger(t.target)||t.target<0||t.target>=stopList.length||![t.speed,t.s,t.until,t.since,t.distance,t.condition,t.trip].every(Number.isFinite)))return false;
 for(const p of [m,m.npc].filter(Boolean)){
  if(p.ticket&&(!station(p.ticket.origin)||!station(p.ticket.destination)||!Number.isSafeInteger(p.ticket.fare)||p.ticket.fare<0||
   !['issued','entered','expired'].includes(p.ticket.state)))return false;
  if(p.journey&&(!['entering','waiting','boarding','aboard','alighting','exiting'].includes(p.journey.stage)||
   !Number.isSafeInteger(p.journey.since)||p.journey.since>m.second||
   !['player',m.npc?.id].includes(p.journey.owner)||
   p.journey.accessOrigin&&![p.journey.accessOrigin.x,p.journey.accessOrigin.z].every(Number.isFinite)||!station(p.journey.origin)||!station(p.journey.destination)||![1,-1].includes(p.journey.dir)))return false;
 }
 return metroIssues(m).length===0;
}
const metroPositionValid=s=>!!s.metro?.journey&&!!metroPassengerPose(s);
function metroReport(m){
 if(!m)return null;
 return {route:METRO.id,stations:STATIONS.length,trains:m.fleet.length,at:m.at,
 states:Object.fromEntries(METRO_PHASES.map(phase=>[phase,m.fleet.filter(t=>t.phase===phase).length])),
 blocks:{...m.blocks},waiting:riders(m).filter(j=>j.stage==='waiting').length,
 passengers:m.fleet.reduce((sum,t)=>sum+t.manifest.length,0),paid:m.paid,refunds:m.refunds,
 completed:m.completed,revenue:m.revenue,netRevenue:m.paid-m.refunds,cost:m.operatingCost,incident:m.incident,
 fleet:m.fleet.map(t=>({id:t.id,phase:t.phase,s:t.s,speed:t.speed,next:stopList[t.target].station,
 direction:stopList[t.target].dir,passengers:t.manifest.length,condition:t.condition,reason:t.reason})),
 issues:metroIssues(m)};
}

return {METRO_PHASES,newMetro,metroETA,buyMetroTicket,enterMetro,refundMetro,leaveAtNextStation,trainPose,metroPassengerPose,metroCitizen,metroResident,metroTick,holdMetro,metroIssues,validMetro,metroPositionValid,metroReport};
}
export const {METRO_PHASES,newMetro,metroETA,buyMetroTicket,enterMetro,refundMetro,leaveAtNextStation,trainPose,metroPassengerPose,metroCitizen,metroResident,metroTick,holdMetro,metroIssues,validMetro,metroPositionValid,metroReport}=createMetroEngine(defaultLayout);

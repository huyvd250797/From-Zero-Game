import{refuelOperator,payObservedFare}from'./economy-transport-costs.js';
import{loadExport,updateExportCustody,settleExport}from'./economy-exports.js';
import {groundHeight} from './regional-world.js';
import {receiveFreight} from './economy-freight-handoff.js';
import {regionalRoster} from './regional-population.js';
import {regionalRoute} from './regional-navigation.js';
import {AIR_CARGO_GATE,AIRCRAFT,AIRFIELD,ALX,DESTINATION,point,groundRoutes,floorRoute,gateWalk,onAirportDoor} from './airport-layout.js';
import {climateAt} from './dynamic-climate.js';
import {cashChange} from './survival-state.js';

const duration={taxiOut:10,takeoff:7,climb:11,approach:11,landing:8,taxiIn:10};
const lockPhases=new Set(['taxiOut','takeoff','approach','landing','taxiIn']);
const groundPhases=new Set(['parked','service','boarding']);
function soften(points){
 const result=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const start={x:(a.x+4*b.x)/5,y:(a.y+4*b.y)/5,z:(a.z+4*b.z)/5};
  const end={x:(c.x+4*b.x)/5,y:(c.y+4*b.y)/5,z:(c.z+4*b.z)/5};
  for(let j=0;j<=8;j++){
   const t=j/8,k=1-t;
   result.push(point(k*k*start.x+2*k*t*b.x+t*t*end.x,k*k*start.z+2*k*t*b.z+t*t*end.z,k*k*start.y+2*k*t*b.y+t*t*end.y));
  }
 }
 return [...result,points.at(-1)];
}
const routes=AIRCRAFT.map((_,i)=>Object.fromEntries(Object.entries(groundRoutes(i)).map(([key,points])=>[key,soften(points)])));
let cargoPath;const vehiclePath=()=>cargoPath??=[point(208,724),point(204,728),point(196,729),point(192.8,726),point(204,728),point(208,724),point(208,714),point(AIR_CARGO_GATE.x,AIR_CARGO_GATE.z,groundHeight(AIR_CARGO_GATE.x,AIR_CARGO_GATE.z))];
export function cargoVehiclePose(m,fraction=0){
 if(m?.exportCargo?.where==='cart')return trackPoint(vehiclePath(),1-Math.min(1,Math.max(0,(m.at-m.exportCargo.since+fraction)/7)));const job=m?.cargo;
 if(job?.where==='returning'){return trackPoint(vehiclePath(),1-Math.min(1,(m.at-job.returnStarted+fraction)/7));}
 if(job?.where==='truck'){
  const progress=Math.max(0,Math.min(1,(m.at-job.since+fraction)/14));
  return trackPoint(vehiclePath(),job.heldAtWarehouse?1:progress<.5?progress*2:2-progress*2);
 }
 return {...vehiclePath()[0],yaw:0};
}
const num=(x,max=Infinity)=>Number.isFinite(x)&&x>=0&&x<=max;
const int=(x,max)=>Number.isSafeInteger(x)&&num(x,max);
const interp=(a,b,t)=>a+(b-a)*t;
export function trackPoint(points,t){
 const d=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z));
 let remaining=Math.max(0,Math.min(1,t))*d.reduce((a,b)=>a+b,0),i=0;
 while(i<d.length-1&&remaining>d[i])remaining-=d[i++];
 const a=points[i],b=points[i+1],f=Math.min(1,remaining/(d[i]||1));
 return {x:interp(a.x,b.x,f),y:interp(a.y,b.y,f),z:interp(a.z,b.z,f),floor:f<.99?a.floor:b.floor,
  yaw:Math.atan2(b.x-a.x,b.z-a.z),pitch:Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))};
}
const age=(a,m)=>m.at-a.since;
const length=(p,stage)=>Math.ceil(duration[stage]/AIRCRAFT[p.i].pace);
export function aircraftPose(p,m,fraction=0){
 const r=routes[p.i],phase=p.phase;
 if(r[phase]){
  const t=(age(p,m)+fraction)/length(p,phase);
  const curve=phase==='takeoff'?Math.max(0,Math.min(1,t))**1.55:
   phase==='landing'?1-(1-Math.max(0,Math.min(1,t)))**1.38:t;
  return trackPoint(r[phase],curve);
 }
 if(phase==='offworld'||phase==='hold')return {...r.climb.at(-1),yaw:Math.PI/2,pitch:0};
 return {...r.taxiOut[0],yaw:0,pitch:0};
}
const change=(p,phase,m)=>{p.phase=phase;p.since=m.at;};
export function newAviation(at){
 return {at,active:null,planes:AIRCRAFT.map((a,i)=>({id:a.id,i,phase:'parked',since:at,due:at+24+i*37,cycle:0,actual:null,arrived:null,
   fuel:100,condition:100,delayed:false,flight:null})),journey:null,booking:null,bags:null,cargo:null,imports:0,delivered:0,
   nextBooking:1,paid:0,refunds:0,history:[]};
}
const flightId=p=>p.id+'-'+(p.cycle+1);
const available=p=>p.phase==='parked'||p.phase==='service';
export function bookFlight(s,i=0,bag=true){
 const m=s.aviation,p=m?.planes[i],spec=AIRCRAFT[i];
 if(!m||!p||!spec.seats||m.booking||m.journey||!available(p)||!onAirportDoor(s.pos)||s.riding||s.transport?.active)return false;
 const fare=DESTINATION.fare+(bag?35000:0);
 if(!cashChange(s,-fare,'EXP_TRANSPORT','ALX · Khứ hồi Hải Minh'))return false;
 m.booking={id:m.nextBooking++,flight:flightId(p),i,seat:1,paid:fare,at:s.minutes};
 if(bag)m.bags={id:'BAG-'+m.booking.id,flight:m.booking.flight,where:'reserved'};
 m.paid+=fare;
 return true;
}
export function cancelBooking(s){
 const m=s.aviation;
 if(!m?.booking||m.journey||!cashChange(s,m.booking.paid,'INC_TEMP','ALX · Hoàn vé chưa làm thủ tục'))return false;
 m.refunds+=m.booking.paid;m.booking=null;m.bags=null;return true;
}
export function checkIn(s){
 const m=s.aviation,b=m?.booking,p=b&&m.planes[b.i];
 if(!b||b.expired||m.journey||!available(p)||!onAirportDoor(s.pos)||s.riding||s.transport?.active)return false;
 m.journey={stage:'terminal',since:m.at,i:b.i,origin:{...s.pos}};
 if(m.bags)m.bags.where='sorting';
 return true;
}
export const airportJourney=s=>s?.aviation?.journey;
export function passengerPose(s,fraction=0){
 const m=s.aviation,j=m?.journey,p=j&&m.planes[j.i];
 if(!j)return null;
 const t=(age(j,m)+fraction);
 if(j.stage==='terminal')return trackPoint([{...floorRoute[0],...j.origin},...floorRoute.slice(1)],t/14);
 if(j.stage==='wait')return {...floorRoute.at(-1),yaw:0};
 if(j.stage==='boarding')return trackPoint(gateWalk(j.i),t/12);
 if(j.stage==='exit')return trackPoint([...gateWalk(j.i)].reverse().concat([...floorRoute].reverse().slice(1)),t/22);
 const q=aircraftPose(p,m,fraction);return {...q,y:q.y+.95};
}
function journeyTick(s,m){
 const j=m.journey;
 if(!j)return;
 const p=m.planes[j.i],t=age(j,m);
 if(j.stage==='terminal'&&t>=14)changeJourney(j,'wait',m);
 if(j.stage==='wait'&&p.phase==='boarding')changeJourney(j,'boarding',m);
 if(j.stage==='boarding'&&age(j,m)>=12){
  changeJourney(j,'aboard',m);
  if(m.bags)m.bags.where='aircraft';
 }
 if(j.stage==='aboard'&&p.phase==='parked'&&p.arrived===m.at){
  changeJourney(j,'exit',m);
  if(m.bags)m.bags.where='arrival';
 }
 const {x,z}=passengerPose(s);s.pos={x,z};
 if(j.stage==='exit'&&age(j,m)>=22){
  m.journey=null;m.booking=null;
  if(m.bags){m.lastBag={...m.bags,where:'claimed'};m.bags=null;}
 }
}
const changeJourney=(j,stage,m)=>{j.stage=stage;j.since=m.at;};
function fly(m,p,closed,s){
 const t=age(p,m),phase=p.phase;
 p.delayed=false;
 if(phase==='parked'&&m.at>=p.due&&!(m.journey?.i===p.i&&m.journey.stage==='exit')){
  p.flight=flightId(p);change(p,'service',m);

 }else if(phase==='service'){
  const amount=Math.min(2,100-p.fuel);if(s.realEconomy&&amount&&!refuelOperator(s,p,amount,'AIR_CARGO')){p.delayed=true;p.reason='FUEL_STOCK_OR_PAYMENT_HOLD';return;}p.fuel=Math.min(100,p.fuel+2);
  if(t>=18&&p.condition<68){p.condition=Math.min(100,p.condition+2);return;}
  if(t>=18){
   change(p,'boarding',m);
   if(m.booking?.i===p.i&&!m.journey){m.booking.expired=true;if(m.bags)m.bags.where='reserved';}
  }
 }else if(phase==='boarding'){
  const waiting=p.i===3&&m.exportCargo?.where==='cart'||m.journey?.i===p.i&&m.journey.stage!=='aboard'||p.i===2&&m.resident?.stage==='boarding';
  if(t<16||waiting)return;
  p.delayed=closed||!!m.active;
  if(!p.delayed){m.active=p.id;change(p,'taxiOut',m);}
 }else if(phase==='taxiOut'&&t>=length(p,phase)){p.delayed=closed;if(!closed){p.actual=m.at;change(p,'takeoff',m);}}
 else if(phase==='takeoff'&&t>=length(p,phase))change(p,'climb',m);
 else if(phase==='climb'&&t>=length(p,phase))change(p,'offworld',m);
 else if(phase==='offworld'){
  if(p.i===3&&!m.cargo&&t>=36){m.cargo={id:'ULD-'+p.flight,flight:p.flight,units:8,where:'aircraft'};m.imports+=8;}
  if(t>=DESTINATION.layover+24+p.i*9)change(p,'hold',m);
 }
 else if(phase==='hold'){
  p.delayed=closed||!!m.active;
  if(!p.delayed){m.active=p.id;change(p,'approach',m);}
 }else if(phase==='approach'&&t>=length(p,phase))change(p,'landing',m);
 else if(phase==='landing'&&t>=length(p,phase))change(p,'taxiIn',m);
 else if(phase==='taxiIn'&&t>=length(p,phase)){
  p.arrived=m.at;p.cycle++;p.due=m.at+108+p.i*17;m.active=null;
  if(m.cargo?.flight===p.flight){m.cargo.where='truck';m.cargo.since=m.at;}
  m.history.unshift({id:p.flight,aircraft:p.id,takeoff:p.actual,arrived:p.arrived});m.history.length=Math.min(30,m.history.length);
  change(p,'parked',m);
 }
 if(['takeoff','climb','offworld','approach','landing'].includes(phase)){p.fuel=Math.max(0,p.fuel-.23);p.condition=Math.max(0,p.condition-.027);}
 if(phase==='climb'&&t>=3&&m.active===p.id)m.active=null;
}
let residentPlan;
function airportResidentPlan(){
 if(residentPlan!==undefined)return residentPlan;
 for(const npc of regionalRoster().filter(n=>n.age>=18&&n.id!=='RES_REG_1092').sort((a,b)=>
  Math.hypot(a.home.x-ALX.x,a.home.z-ALX.z)-Math.hypot(b.home.x-ALX.x,b.home.z-ALX.z))){
  const home={x:npc.home.door[0],y:4,z:npc.home.door[1]},r=regionalRoute(home,ALX,'walk');
  if(r?.path.length){
   residentPlan={npc,path:[home,...r.path.map(p=>({...p,y:4}))],minutes:Math.max(12,Math.ceil(r.path.length*3))};
   return residentPlan;
  }
 }
 return residentPlan=null;
}
function tickResident(m,s){
 const n=m.resident,p=m.planes[2];
 if(!n){
  if(m.at%2880===450&&airportResidentPlan())m.resident={stage:'walking',since:m.at};
  return;
 }
 const t=age(n,m);
 if(n.stage==='walking'&&t>=airportResidentPlan().minutes)changeJourney(n,'terminal',m);
 else if(n.stage==='terminal'&&t>=14)changeJourney(n,'wait',m);
 else if(n.stage==='wait'&&p.phase==='boarding'&&age(p,m)<8){if(!s.realEconomy||payObservedFare(s,airportResidentPlan().npc.id,'air',p.flight,DESTINATION.fare))changeJourney(n,'boarding',m);}
 else if(n.stage==='boarding'&&t>=12)changeJourney(n,'aboard',m);
 else if(n.stage==='aboard'&&p.phase==='parked'&&p.arrived===m.at)changeJourney(n,'exit',m);
 else if(n.stage==='exit'&&t>=22)changeJourney(n,'returning',m);
 else if(n.stage==='returning'&&t>=airportResidentPlan().minutes)m.resident=null;
}
export function aviationResident(m,fraction=0){
 const n=m?.resident,plan=n&&airportResidentPlan();
 if(!n||!plan)return null;
 const travel=['walking','returning'].includes(n.stage),hidden=n.stage==='aboard';
 const p=travel?trackPoint(n.stage==='returning'?[...plan.path].reverse():plan.path,(age(n,m)+fraction)/plan.minutes):
  passengerPose({aviation:{...m,journey:{...n,i:2}}},fraction);
 return {id:plan.npc.id,npc:plan.npc,pos:p,yaw:p.yaw,moving:!hidden,active:true,ambient:true,coastal:true,
  airLevel:travel?null:p.y,inside:hidden,mode:'walk',walkRate:1,status:n.stage==='wait'?'Chờ chuyến bay':'Hành trình sân bay'};
}
export function aviationTick(s){
 const m=s.aviation;if(!m||m.at>=s.minutes)return;
 m.at=s.minutes;
 const w=climateAt(s.minutes),closed=w.storm>.53||w.rain>.87;
 const first=m.planes.slice().sort((a,b)=>Number(b.phase==='hold')-Number(a.phase==='hold')||a.since-b.since||a.i-b.i);
 for(const p of first)fly(m,p,closed,s);
 if(s.realEconomy){const p=m.planes[3],id='AIR_'+p.flight;if(p.phase==='service'&&!m.exportCargo&&!m.cargo){const o=loadExport(s,'air','CARGO_CART_AL',id);if(o)m.exportCargo={id,orderId:o.id,flight:p.flight,where:'cart',since:m.at};}const c=m.exportCargo;if(c&&c.flight===p.flight){if(c.where==='cart'&&m.at-c.since>=7&&['service','boarding'].includes(p.phase)){c.where='aircraft';updateExportCustody(s,c.id,'aircraft',p.id);}if(c.where==='aircraft'&&p.phase==='offworld'&&m.at-p.since>=36&&settleExport(s,c.id,m.at)){m.exportCargo=null;}}}
 if(s.realEconomy&&m.cargo?.where==='truck'&&m.at-m.cargo.since>=7){
  m.cargo.heldAtWarehouse=true;
  if(receiveFreight(s,m.cargo,'air')){m.delivered+=m.cargo.units;m.cargo.where='returning';m.cargo.returnStarted=m.at;}
 }else if(!s.realEconomy&&m.cargo?.where==='truck'&&m.at-m.cargo.since>=14){m.delivered+=m.cargo.units;m.cargo=null;}
 if(m.cargo?.where==='returning'&&m.at-m.cargo.returnStarted>=7)m.cargo=null;
 journeyTick(s,m);tickResident(m,s);
}
export function aviationIssues(m){
 const locks=m.planes.filter(p=>lockPhases.has(p.phase)||p.phase==='climb'&&age(p,m)<3);
 return [
  ...(locks.length>1||locks.length&&locks[0].id!==m.active||!locks.length&&m.active?[ 'Xung đột quyền đường băng' ]:[]),
  ...(m.imports!==m.delivered+(m.cargo?.where==='returning'?0:m.cargo?.units||0)?['Mất cân đối lô hàng']:[]),
  ...(m.journey&&!m.booking||m.bags&&m.bags.flight!==m.booking?.flight?['Sai manifest']:[])
 ];
}
export function validAviation(s){
 const m=s.aviation;if(m===undefined)return true;
 if(!m||!int(m.at,s.minutes)||!Array.isArray(m.planes)||m.planes.length!==AIRCRAFT.length||
 !Array.isArray(m.history)||m.history.length>30||![m.imports,m.delivered,m.nextBooking,m.paid,m.refunds].every(x=>int(x)))return false;
 if(!m.planes.every((p,i)=>p&&p.i===i&&p.id===AIRCRAFT[i].id&&
 (groundPhases.has(p.phase)||Object.hasOwn(duration,p.phase)||['offworld','hold'].includes(p.phase))&&
 int(p.since,m.at)&&int(p.due)&&int(p.cycle)&&num(p.fuel,100)&&num(p.condition,100)))return false;
 if(m.booking&&(!int(m.booking.i,2)||!int(m.booking.id,m.nextBooking-1)||!int(m.booking.at,m.at)||!int(m.booking.paid,DESTINATION.fare+35000)||
 ![DESTINATION.fare,DESTINATION.fare+35000].includes(m.booking.paid)))return false;
 if(m.journey&&(!m.booking||m.journey.i!==m.booking.i||!int(m.journey.since,m.at)||!['terminal','wait','boarding','aboard','exit'].includes(m.journey.stage)))return false;
 if(m.bags&&(!m.booking||m.bags.id!=='BAG-'+m.booking.id||!['reserved','sorting','aircraft','arrival'].includes(m.bags.where)))return false;
 if(m.resident&&(!int(m.resident.since,m.at)||!['walking','terminal','wait','boarding','aboard','exit','returning'].includes(m.resident.stage)))return false;
 if(m.cargo&&(!int(m.cargo.units,8)||!['truck','aircraft','returning'].includes(m.cargo.where)||m.cargo.where==='returning'&&(!int(m.cargo.returnStarted,m.at)||!m.cargo.economyLotId)||m.cargo.where==='truck'&&!int(m.cargo.since,m.at)))return false;
 return aviationIssues(m).length===0;
}
export function aviationPositionValid(s){
 if(!airportJourney(s)||s.riding||s.transport?.active)return false;
 const p=passengerPose(s);return Math.hypot(s.pos.x-p.x,s.pos.z-p.z)<.1;
}
export const aviationReport=m=>m&&{airport:'ALX',runway:m.active,stands:AIRFIELD.stands.map((g,i)=>({id:g.id,
 aircraft:m.planes[i].id,phase:m.planes[i].phase})),flights:m.planes.map(p=>({...p,pose:['offworld','hold'].includes(p.phase)?null:aircraftPose(p,m)})),
 passenger:m.journey,resident:m.resident??null,booking:m.booking,baggage:m.bags,cargo:m.cargo,imports:m.imports,delivered:m.delivered,history:m.history,issues:aviationIssues(m)};
